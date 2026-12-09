import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  ContentBriefSchema,
  QUALITY_PASS_SCORE_MIN,
  QualityReportSchema,
  ReelcraftEpisodeSchema,
  WebtrahArticleSchema,
  findEmDashes,
  type ContentBrief,
  type QualityFinding,
  type QualityReport,
  type ReelcraftEpisode,
  type WebtrahArticle,
} from '../contracts/index.js';
import { checkCannibalization } from '../state/cannibalization.js';
import { ContentRepository } from '../state/content.repo.js';
import { computeContentHash } from '../state/lifecycle.js';
import { scanAntiSlop } from './antislop.js';
import { evaluateClaimCompliance, evaluateReelcraftCompliance } from './compliance-gate.js';
import { lintWebtrahArticleSeo } from './seo-linter.js';
import {
  buildWebtrahJsonLd,
  validateWebtrahJsonLd,
} from '../adapters/webtrah/jsonld-builder.js';

export interface QualityGateInput {
  brief: unknown;
  webtrahArticle?: unknown;
  reelcraftEpisodes?: readonly unknown[];
  db?: DatabaseSync;
  knownWebtrahSlugs?: ReadonlySet<string>;
  runId?: string;
  evaluatedAt?: string;
}

function collectKnownWebtrahSlugs(
  db: DatabaseSync | undefined,
  extra?: ReadonlySet<string>,
): Set<string> {
  const slugs = new Set<string>(extra ?? []);
  if (!db) {
    return slugs;
  }

  const repo = new ContentRepository(db);
  for (const item of repo.listContentItems()) {
    if (item.status === 'ARCHIVED' || item.status === 'REJECTED') {
      continue;
    }
    for (const proj of repo.listProjectionsByBriefId(item.id)) {
      if (proj.target === 'webtrah-blog') {
        slugs.add(proj.projectionSlug);
      }
    }
  }

  return slugs;
}

export function evaluateQualityGate(input: QualityGateInput): QualityReport {
  const blockers: QualityFinding[] = [];
  const warnings: QualityFinding[] = [];
  let score = 100;

  const contentHash = computeContentHash({
    brief: input.brief,
    webtrahArticle: input.webtrahArticle ?? null,
    reelcraftEpisodes: input.reelcraftEpisodes ?? [],
  });

  // QA-BLK-002: Recursive zero-em-dash check runs across all raw inputs regardless of schema pass.
  for (const hit of findEmDashes(input.brief, 'brief')) {
    blockers.push({
      ruleId: 'QA-BLK-002',
      severity: 'blocker',
      target: 'brief',
      path: hit,
      message: 'Forbidden em dash character (\\u2014) detected',
    });
  }
  if (input.webtrahArticle !== undefined) {
    for (const hit of findEmDashes(input.webtrahArticle, 'webtrahArticle')) {
      blockers.push({
        ruleId: 'QA-BLK-002',
        severity: 'blocker',
        target: 'webtrah-blog',
        path: hit,
        message: 'Forbidden em dash character (\\u2014) detected',
      });
    }
  }
  if (input.reelcraftEpisodes) {
    for (let i = 0; i < input.reelcraftEpisodes.length; i += 1) {
      for (const hit of findEmDashes(input.reelcraftEpisodes[i], `reelcraftEpisodes[${i}]`)) {
        blockers.push({
          ruleId: 'QA-BLK-002',
          severity: 'blocker',
          target: 'reelcraft-episode',
          path: hit,
          message: 'Forbidden em dash character (\\u2014) detected',
        });
      }
    }
  }

  // QA-BLK-001: Canonical ContentBrief validation.
  const briefParsed = ContentBriefSchema.safeParse(input.brief);
  let validBrief: ContentBrief | null = null;
  if (!briefParsed.success) {
    for (const issue of briefParsed.error.issues) {
      blockers.push({
        ruleId: 'QA-BLK-001',
        severity: 'blocker',
        target: 'brief',
        path: issue.path.join('.') || 'brief',
        message: issue.message,
      });
    }
  } else {
    validBrief = briefParsed.data;
  }

  let claimCount = 0;
  let verifiedClaimCount = 0;
  let webtrahWordCount: number | undefined;
  let webtrahH2Count: number | undefined;
  let reelcraftEpisodeCount: number | undefined;
  let cannibalizationMaxOverlap: number | undefined;

  if (validBrief) {
    claimCount = validBrief.claims.length;
    const claimCheck = evaluateClaimCompliance(validBrief);
    verifiedClaimCount = claimCheck.verifiedClaimCount;
    blockers.push(...claimCheck.blockers);

    // QA-BLK-004: Cannibalization & duplicate guard against SQLite ledger.
    if (input.db) {
      const cannib = checkCannibalization(input.db, {
        briefId: validBrief.id,
        slug: validBrief.id,
        primaryKeyword: validBrief.primaryKeyword,
        targets: validBrief.targets,
      });
      cannibalizationMaxOverlap = cannib.maxSimilarity;

      for (const match of cannib.blockers) {
        blockers.push({
          ruleId: 'QA-BLK-004',
          severity: 'blocker',
          target: 'brief',
          path: 'primaryKeyword',
          message: `Duplicate ${match.reason} collision with active brief "${match.existingBriefId}"`,
        });
      }
      for (const match of cannib.warnings) {
        score -= 10;
        warnings.push({
          ruleId: 'EDIT-004',
          severity: 'warning',
          target: 'brief',
          path: 'primaryKeyword',
          message: `High keyword overlap (${Math.round(match.similarity * 100)}%) with brief "${match.existingBriefId}"`,
        });
      }
    }

    // Webtrah projection validation (QA-BLK-005..008).
    if (validBrief.targets.includes('webtrah-blog')) {
      if (input.webtrahArticle === undefined) {
        blockers.push({
          ruleId: 'QA-BLK-005',
          severity: 'blocker',
          target: 'webtrah-blog',
          path: 'webtrahArticle',
          message: 'Brief targets "webtrah-blog" but no WebtrahArticle projection was provided',
        });
      } else {
        const parsedArticle = WebtrahArticleSchema.safeParse(input.webtrahArticle);
        if (!parsedArticle.success) {
          for (const issue of parsedArticle.error.issues) {
            blockers.push({
              ruleId: 'QA-BLK-005',
              severity: 'blocker',
              target: 'webtrah-blog',
              path: issue.path.join('.') || 'webtrahArticle',
              message: issue.message,
            });
          }
        } else {
          const article: WebtrahArticle = parsedArticle.data;
          const knownSlugs = collectKnownWebtrahSlugs(input.db, input.knownWebtrahSlugs);
          const seoLint = lintWebtrahArticleSeo(article, knownSlugs);
          webtrahWordCount = seoLint.wordCount;
          webtrahH2Count = seoLint.h2Count;

          blockers.push(...seoLint.blockers);
          const jsonLd = buildWebtrahJsonLd(article);
          for (const jsonLdError of validateWebtrahJsonLd(article, jsonLd)) {
            blockers.push({
              ruleId: 'QA-BLK-008',
              severity: 'blocker',
              target: 'webtrah-blog',
              path: 'seoSchemaJsonLd',
              message: jsonLdError,
            });
          }
          for (const w of seoLint.warnings) {
            score -= w.penalty;
            warnings.push(w.finding);
          }

          for (const hit of scanAntiSlop(article.bodyMarkdown, 'webtrah-blog', 'bodyMarkdown')) {
            score -= hit.penalty;
            warnings.push(hit.finding);
          }
          for (const hit of scanAntiSlop(article.title, 'webtrah-blog', 'title')) {
            score -= hit.penalty;
            warnings.push(hit.finding);
          }
        }
      }
    }

    // Reelcraft projection validation (QA-BLK-009..010).
    if (validBrief.targets.includes('reelcraft-episode')) {
      const episodes = input.reelcraftEpisodes ?? [];
      reelcraftEpisodeCount = episodes.length;

      if (episodes.length === 0) {
        blockers.push({
          ruleId: 'QA-BLK-009',
          severity: 'blocker',
          target: 'reelcraft-episode',
          path: 'reelcraftEpisodes',
          message: 'Brief targets "reelcraft-episode" but no ReelcraftEpisode projection was provided',
        });
      } else {
        for (let i = 0; i < episodes.length; i += 1) {
          const parsedEpisode = ReelcraftEpisodeSchema.safeParse(episodes[i]);
          if (!parsedEpisode.success) {
            for (const issue of parsedEpisode.error.issues) {
              blockers.push({
                ruleId: 'QA-BLK-009',
                severity: 'blocker',
                target: 'reelcraft-episode',
                path: `reelcraftEpisodes[${i}].${issue.path.join('.')}`,
                message: issue.message,
              });
            }
          } else {
            const episode: ReelcraftEpisode = parsedEpisode.data;
            const comp = evaluateReelcraftCompliance(episode, i);
            blockers.push(...comp.blockers);
            for (const w of comp.warnings) {
              score -= w.penalty;
              warnings.push(w.finding);
            }

            const hookHits = scanAntiSlop(
              episode.hook.headline,
              'reelcraft-episode',
              `reelcraftEpisodes[${i}].hook.headline`,
            );
            for (const hit of hookHits) {
              score -= hit.penalty;
              warnings.push(hit.finding);
            }
          }
        }
      }
    }
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(score)));
  const passed = blockers.length === 0 && finalScore >= QUALITY_PASS_SCORE_MIN;
  const briefId = validBrief?.id ?? 'invalid-brief';

  return QualityReportSchema.parse({
    schemaVersion: '1.0',
    runId: input.runId ?? `qa-${crypto.randomUUID().slice(0, 12)}`,
    briefId,
    contentHash,
    evaluatedAt: input.evaluatedAt ?? new Date().toISOString(),
    passed,
    score: finalScore,
    blockers,
    warnings,
    metrics: {
      claimCount,
      verifiedClaimCount,
      ...(webtrahWordCount !== undefined ? { webtrahWordCount } : {}),
      ...(webtrahH2Count !== undefined ? { webtrahH2Count } : {}),
      ...(reelcraftEpisodeCount !== undefined ? { reelcraftEpisodeCount } : {}),
      ...(cannibalizationMaxOverlap !== undefined ? { cannibalizationMaxOverlap } : {}),
    },
  });
}

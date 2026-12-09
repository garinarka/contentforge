import type { DatabaseSync } from 'node:sqlite';
import type { ContentTarget } from './content.repo.js';
import { ContentRepository } from './content.repo.js';

export const CANNIBALIZATION_WARNING_THRESHOLD = 0.6;

const STOPWORDS: ReadonlySet<string> = new Set([
  'yang',
  'dan',
  'di',
  'ke',
  'dari',
  'untuk',
  'pada',
  'dengan',
  'atau',
  'ini',
  'itu',
  'adalah',
  'dalam',
  'cara',
  'apa',
  'agar',
  'bagi',
  'the',
  'and',
  'for',
  'with',
  'how',
  'to',
  'of',
  'in',
  'on',
  'a',
  'an',
]);

export function normalizeKeyword(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeKeyword(input: string): Set<string> {
  const normalized = normalizeKeyword(input);
  const tokens = normalized
    .split(/[\s-]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
  return new Set(tokens);
}

export function computeJaccardSimilarity(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 || b.size === 0) {
    return 0;
  }

  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) {
      intersection += 1;
    }
  }

  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : Number((intersection / union).toFixed(4));
}

export interface CannibalizationMatch {
  existingBriefId: string;
  existingKeyword: string;
  sharedTargets: ContentTarget[];
  reason: 'exact-slug' | 'exact-keyword' | 'high-token-overlap';
  severity: 'blocker' | 'warning';
  similarity: number;
}

export interface CannibalizationCheckResult {
  normalizedKeyword: string;
  maxSimilarity: number;
  blockers: CannibalizationMatch[];
  warnings: CannibalizationMatch[];
}

export function checkCannibalization(
  db: DatabaseSync,
  candidate: {
    briefId?: string;
    slug?: string;
    primaryKeyword: string;
    targets?: readonly ContentTarget[];
  },
): CannibalizationCheckResult {
  const repo = new ContentRepository(db);
  const allItems = repo.listContentItems();
  const normalizedCandidate = normalizeKeyword(candidate.primaryKeyword);
  const candidateTokens = tokenizeKeyword(candidate.primaryKeyword);
  const candidateTargets = new Set<ContentTarget>(
    candidate.targets && candidate.targets.length > 0
      ? candidate.targets
      : ['webtrah-blog', 'reelcraft-episode'],
  );

  const blockers: CannibalizationMatch[] = [];
  const warnings: CannibalizationMatch[] = [];
  let maxSimilarity = 0;

  for (const existing of allItems) {
    if (existing.status === 'ARCHIVED' || existing.status === 'REJECTED') {
      continue;
    }
    if (candidate.briefId && existing.id === candidate.briefId) {
      continue;
    }

    const sharedTargets = existing.targets.filter((target) => candidateTargets.has(target));

    if (candidate.slug && existing.id === candidate.slug) {
      blockers.push({
        existingBriefId: existing.id,
        existingKeyword: existing.primaryKeyword,
        sharedTargets,
        reason: 'exact-slug',
        severity: 'blocker',
        similarity: 1,
      });
      maxSimilarity = 1;
      continue;
    }

    if (sharedTargets.length === 0) {
      continue;
    }

    if (existing.normalizedKeyword === normalizedCandidate && normalizedCandidate.length > 0) {
      blockers.push({
        existingBriefId: existing.id,
        existingKeyword: existing.primaryKeyword,
        sharedTargets,
        reason: 'exact-keyword',
        severity: 'blocker',
        similarity: 1,
      });
      maxSimilarity = 1;
      continue;
    }

    const existingTokens = tokenizeKeyword(existing.primaryKeyword);
    const similarity = computeJaccardSimilarity(candidateTokens, existingTokens);
    if (similarity > maxSimilarity) {
      maxSimilarity = similarity;
    }

    if (similarity >= CANNIBALIZATION_WARNING_THRESHOLD) {
      warnings.push({
        existingBriefId: existing.id,
        existingKeyword: existing.primaryKeyword,
        sharedTargets,
        reason: 'high-token-overlap',
        severity: 'warning',
        similarity,
      });
    }
  }

  return {
    normalizedKeyword: normalizedCandidate,
    maxSimilarity,
    blockers,
    warnings,
  };
}

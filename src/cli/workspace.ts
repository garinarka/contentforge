import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import {
  ContentBriefSchema,
  type ContentBrief,
  type ReelcraftEpisode,
  type WebtrahArticle,
} from '../contracts/index.js';
import { resolveSafeChildPath } from '../security/index.js';
import {
  ContentRepository,
  computeContentHash,
  syncContentHash,
  type LifecycleStatus,
} from '../state/index.js';

export interface LoadedBriefWorkspace {
  briefDir: string;
  briefPath: string;
  notesPath: string;
  briefRaw: unknown;
  brief: ContentBrief;
  webtrahArticleRaw?: unknown;
  reelcraftEpisodesRaw: unknown[];
  contentHash: string;
}

export function readJsonFile(filePath: string): unknown {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as unknown;
}

export function resolveBriefDirectory(
  cwd: string,
  briefId: string,
  overrideDir?: string,
): string {
  if (overrideDir) {
    return path.resolve(cwd, overrideDir);
  }
  const briefsRoot = path.resolve(cwd, 'workspace', 'briefs');
  fs.mkdirSync(briefsRoot, { recursive: true });
  return resolveSafeChildPath(briefsRoot, briefId);
}

export function loadBriefWorkspace(briefDir: string): LoadedBriefWorkspace {
  const briefPath = resolveSafeChildPath(briefDir, 'brief.json');
  if (!fs.existsSync(briefPath)) {
    throw new Error(`Brief file not found at ${briefPath}`);
  }

  const briefRaw = readJsonFile(briefPath);
  const brief = ContentBriefSchema.parse(briefRaw);
  const notesPath = resolveSafeChildPath(briefDir, 'notes.md');

  const webtrahPath = path.join(briefDir, 'projections', 'webtrah-article.json');
  const webtrahArticleRaw = fs.existsSync(webtrahPath) ? readJsonFile(webtrahPath) : undefined;

  const reelcraftDir = path.join(briefDir, 'projections', 'reelcraft');
  const reelcraftEpisodesRaw: unknown[] = [];
  if (fs.existsSync(reelcraftDir)) {
    const entries = fs
      .readdirSync(reelcraftDir)
      .filter((name) => name.endsWith('.json'))
      .sort();
    for (const fileName of entries) {
      reelcraftEpisodesRaw.push(readJsonFile(path.join(reelcraftDir, fileName)));
    }
  }

  const contentHash = computeContentHash({
    brief: briefRaw,
    webtrahArticle: webtrahArticleRaw ?? null,
    reelcraftEpisodes: reelcraftEpisodesRaw,
  });

  return {
    briefDir,
    briefPath,
    notesPath,
    briefRaw,
    brief,
    webtrahArticleRaw,
    reelcraftEpisodesRaw,
    contentHash,
  };
}

export function syncBriefToDatabase(
  db: DatabaseSync,
  loaded: LoadedBriefWorkspace,
  cwd: string,
): { status: LifecycleStatus; invalidated: boolean } {
  const repo = new ContentRepository(db);
  const existing = repo.getContentItemById(loaded.brief.id);
  const hasProjections =
    loaded.webtrahArticleRaw !== undefined || loaded.reelcraftEpisodesRaw.length > 0;
  const relBriefPath = path.relative(cwd, loaded.briefPath) || loaded.briefPath;

  let status: LifecycleStatus;
  let invalidated = false;

  if (!existing) {
    status = hasProjections ? 'DRAFTED' : 'BRIEFED';
    repo.upsertContentItem({
      id: loaded.brief.id,
      clusterId: loaded.brief.clusterId,
      intent: loaded.brief.intent,
      targets: loaded.brief.targets,
      primaryKeyword: loaded.brief.primaryKeyword,
      status,
      contentHash: loaded.contentHash,
      scheduledDate: loaded.brief.scheduledDate ?? null,
      briefPath: relBriefPath,
    });
  } else {
    const syncResult = syncContentHash(db, loaded.brief.id, loaded.contentHash);
    invalidated = syncResult.invalidated;
    status =
      syncResult.status === 'BRIEFED' && hasProjections ? 'DRAFTED' : syncResult.status;

    repo.upsertContentItem({
      id: loaded.brief.id,
      clusterId: loaded.brief.clusterId,
      intent: loaded.brief.intent,
      targets: loaded.brief.targets,
      primaryKeyword: loaded.brief.primaryKeyword,
      status,
      contentHash: loaded.contentHash,
      scheduledDate: loaded.brief.scheduledDate ?? null,
      liveUrl: existing.liveUrl,
      briefPath: relBriefPath,
    });
  }

  repo.replaceClaims(
    loaded.brief.id,
    loaded.brief.claims.map((claim) => ({
      id: claim.id,
      category: claim.category,
      statement: claim.statement,
      sourceType: claim.sourceType,
      sourceRef: claim.sourceRef,
      verified: claim.verified,
      verifiedBy: claim.verifiedBy,
      verifiedAt: claim.verifiedAt,
    })),
  );

  if (loaded.webtrahArticleRaw && typeof loaded.webtrahArticleRaw === 'object') {
    const slug = (loaded.webtrahArticleRaw as Partial<WebtrahArticle>).slug ?? loaded.brief.id;
    repo.upsertProjection({
      id: `${loaded.brief.id}:webtrah:${slug}`,
      briefId: loaded.brief.id,
      target: 'webtrah-blog',
      projectionSlug: slug,
      artifactPath: path.join('projections', 'webtrah-article.json'),
    });
  }

  for (const rawEp of loaded.reelcraftEpisodesRaw) {
    if (rawEp && typeof rawEp === 'object') {
      const ep = rawEp as Partial<ReelcraftEpisode>;
      if (ep.id) {
        const plan = loaded.brief.reelcraftPlans?.find((p) => p.episodeId === ep.id);
        repo.upsertProjection({
          id: `${loaded.brief.id}:reelcraft:${ep.id}`,
          briefId: loaded.brief.id,
          target: 'reelcraft-episode',
          projectionSlug: ep.id,
          angle: plan?.angle ?? null,
          artifactPath: path.join('projections', 'reelcraft', `${ep.id}.json`),
        });
      }
    }
  }

  return { status, invalidated };
}

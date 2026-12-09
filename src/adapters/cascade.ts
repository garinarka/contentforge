import type { DatabaseSync } from 'node:sqlite';
import {
  ContentBriefSchema,
  ReelcraftEpisodeSchema,
  WebtrahArticleSchema,
  type ContentBrief,
  type ReelcraftEpisode,
  type WebtrahArticle,
} from '../contracts/index.js';
import {
  assertApprovedForExport,
  computeContentHash,
  recordExport,
  type ApprovalRecord,
} from '../state/lifecycle.js';
import {
  buildWebtrahIdempotencyKey,
  pushWebtrahDraft,
  writeWebtrahBundle,
  type WebtrahBundleFiles,
  type WebtrahDraftPushConfig,
  type WebtrahDraftPushResult,
} from './webtrah/index.js';
import {
  handoffToReelcraftWorkspace,
  writeReelcraftBundle,
  type ReelcraftBundleFiles,
} from './reelcraft/index.js';

export interface CascadeExportInput {
  db: DatabaseSync;
  brief: ContentBrief;
  webtrahArticle?: WebtrahArticle;
  reelcraftEpisodes?: readonly ReelcraftEpisode[];
  outRootDir: string;
  dryRun?: boolean;
  pushWebtrah?: boolean;
  webtrahPushConfig?: WebtrahDraftPushConfig;
  handoffReelcraft?: boolean;
  reelcraftRootDir?: string;
  forceReelcraftOverwrite?: boolean;
  fetchImpl?: typeof fetch;
}

export interface CascadeExportResult {
  briefId: string;
  contentHash: string;
  dryRun: boolean;
  approvalId: string | null;
  webtrahBundle: WebtrahBundleFiles | null;
  webtrahPush: WebtrahDraftPushResult | null;
  reelcraftBundles: ReelcraftBundleFiles[];
  reelcraftWorkspaceHandoffs: Array<ReelcraftBundleFiles & { assetsDir: string }>;
}

export async function exportContentCascade(
  input: CascadeExportInput,
): Promise<CascadeExportResult> {
  const brief = ContentBriefSchema.parse(input.brief);
  const dryRun = Boolean(input.dryRun);

  const webtrahArticle = input.webtrahArticle
    ? WebtrahArticleSchema.parse(input.webtrahArticle)
    : undefined;
  const reelcraftEpisodes = (input.reelcraftEpisodes ?? []).map((ep) =>
    ReelcraftEpisodeSchema.parse(ep),
  );

  const contentHash = computeContentHash({
    brief,
    webtrahArticle: webtrahArticle ?? null,
    reelcraftEpisodes,
  });

  // Fail closed on every non-dry-run export or downstream push (ADR-0005).
  let approval: ApprovalRecord | null = null;
  if (!dryRun) {
    approval = assertApprovedForExport(input.db, brief.id, contentHash);
  }

  const approvalMeta = approval
    ? {
        approvalId: approval.id,
        reviewer: approval.reviewer,
        decidedAt: approval.decidedAt,
      }
    : null;

  let webtrahBundle: WebtrahBundleFiles | null = null;
  let webtrahPush: WebtrahDraftPushResult | null = null;
  const reelcraftBundles: ReelcraftBundleFiles[] = [];
  const reelcraftWorkspaceHandoffs: Array<ReelcraftBundleFiles & { assetsDir: string }> = [];

  if (brief.targets.includes('webtrah-blog') && webtrahArticle) {
    const idempotencyKey = buildWebtrahIdempotencyKey(brief.id, contentHash);

    if (dryRun) {
      recordExport(input.db, {
        briefId: brief.id,
        approvalId: null,
        target: 'webtrah-bundle',
        destination: `out/webtrah/${webtrahArticle.slug}`,
        idempotencyKey,
        dryRun: true,
        outcome: 'dry-run',
      });
    } else {
      webtrahBundle = writeWebtrahBundle({
        article: webtrahArticle,
        outRootDir: input.outRootDir,
        contentHash,
        approval: approvalMeta,
      });
      recordExport(input.db, {
        briefId: brief.id,
        approvalId: approval?.id ?? null,
        target: 'webtrah-bundle',
        destination: webtrahBundle.outputDir,
        idempotencyKey,
        dryRun: false,
        outcome: 'success',
      });
    }

    if (input.pushWebtrah) {
      if (!input.webtrahPushConfig) {
        throw new Error('webtrahPushConfig is required when pushWebtrah=true');
      }
      try {
        webtrahPush = await pushWebtrahDraft({
          article: webtrahArticle,
          contentHash,
          approvalAudit: approvalMeta ?? {
            approvalId: 'dry-run-preview',
            reviewer: 'dry-run',
            decidedAt: new Date().toISOString(),
          },
          dryRun,
          config: input.webtrahPushConfig,
          fetchImpl: input.fetchImpl,
        });

        recordExport(input.db, {
          briefId: brief.id,
          approvalId: approval?.id ?? null,
          target: 'webtrah-draft-api',
          destination: webtrahPush.endpoint,
          idempotencyKey: webtrahPush.idempotencyKey,
          dryRun,
          outcome: dryRun ? 'dry-run' : 'success',
          details: { httpStatus: webtrahPush.httpStatus },
        });
      } catch (error) {
        recordExport(input.db, {
          briefId: brief.id,
          approvalId: approval?.id ?? null,
          target: 'webtrah-draft-api',
          destination: input.webtrahPushConfig.apiUrl,
          idempotencyKey,
          dryRun,
          outcome: 'failed',
          details: { error: error instanceof Error ? error.message : String(error) },
        });
        throw error;
      }
    }
  }

  if (brief.targets.includes('reelcraft-episode')) {
    for (const episode of reelcraftEpisodes) {
      const idempotencyKey = `cf-${brief.id}-${episode.id}-${contentHash.slice(0, 12)}`;

      if (dryRun) {
        recordExport(input.db, {
          briefId: brief.id,
          approvalId: null,
          target: 'reelcraft-bundle',
          destination: `out/reelcraft/${episode.id}`,
          idempotencyKey,
          dryRun: true,
          outcome: 'dry-run',
        });
        if (input.handoffReelcraft) {
          recordExport(input.db, {
            briefId: brief.id,
            approvalId: null,
            target: 'reelcraft-workspace',
            destination: `content/episodes/${episode.id}`,
            idempotencyKey,
            dryRun: true,
            outcome: 'dry-run',
          });
        }
        continue;
      }

      const bundle = writeReelcraftBundle({
        briefId: brief.id,
        episode,
        outRootDir: input.outRootDir,
        briefThesis: brief.coreThesis,
        approval: approvalMeta,
      });
      reelcraftBundles.push(bundle);

      recordExport(input.db, {
        briefId: brief.id,
        approvalId: approval?.id ?? null,
        target: 'reelcraft-bundle',
        destination: bundle.outputDir,
        idempotencyKey,
        dryRun: false,
        outcome: 'success',
      });

      if (input.handoffReelcraft) {
        if (!input.reelcraftRootDir) {
          throw new Error('reelcraftRootDir is required when handoffReelcraft=true');
        }
        const handoff = handoffToReelcraftWorkspace({
          briefId: brief.id,
          episode,
          reelcraftRootDir: input.reelcraftRootDir,
          briefThesis: brief.coreThesis,
          approval: approvalMeta,
          force: input.forceReelcraftOverwrite,
        });
        reelcraftWorkspaceHandoffs.push(handoff);

        recordExport(input.db, {
          briefId: brief.id,
          approvalId: approval?.id ?? null,
          target: 'reelcraft-workspace',
          destination: handoff.outputDir,
          idempotencyKey,
          dryRun: false,
          outcome: 'success',
        });
      }
    }
  }

  return {
    briefId: brief.id,
    contentHash,
    dryRun,
    approvalId: approval?.id ?? null,
    webtrahBundle,
    webtrahPush,
    reelcraftBundles,
    reelcraftWorkspaceHandoffs,
  };
}

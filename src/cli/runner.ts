import fs from 'node:fs';
import path from 'node:path';
import {
  LocalNotesResearchProvider,
  buildContextPacket,
  formatContextPacketMarkdown,
  generateValidatedJson,
  getLlmProvider,
  type LlmProviderId,
} from '../ai/index.js';
import { exportContentCascade } from '../adapters/index.js';
import {
  ContentBriefSchema,
  ReelcraftEpisodeSchema,
  WebtrahArticleSchema,
  type ContentBrief,
  type ReelcraftEpisode,
  type WebtrahArticle,
} from '../contracts/index.js';
import { evaluateQualityGate } from '../quality/index.js';
import { redactError, resolveSafeChildPath } from '../security/index.js';
import {
  ClusterRepository,
  ContentRepository,
  approveBrief,
  checkCannibalization,
  getLatestApproval,
  getLatestQaRun,
  markPublished,
  openDatabase,
  recordQaRun,
  rejectBrief,
  runMigrations,
  type ClusterProduct,
  type ContentTarget,
} from '../state/index.js';
import { getBooleanFlag, getStringFlag, parseCliArgs, requireStringFlag } from './args.js';
import { loadBriefWorkspace, resolveBriefDirectory, syncBriefToDatabase } from './workspace.js';

export interface CliRuntimeOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
  fetchImpl?: typeof fetch;
}

const HELP_TEXT = [
  'Contentforge CLI (v0.1.0)',
  '',
  'Commands:',
  '  init                                        Initialize local SQLite WAL store and run migrations',
  '  cluster:add --id --product --name --pillar [--description]',
  '  cluster:list [--product=webtrah|reelcraft|shared]',
  '  cluster:check --keyword [--slug] [--targets=webtrah-blog,reelcraft-episode]',
  '  brief:new --id --cluster --intent --targets --keyword [--scheduled=YYYY-MM-DD]',
  '  brief:sync --id [--brief-dir]',
  '  packet --id [--brief-dir] [--format=md|json]',
  '  project --id [--mode=agent|llm] [--provider=gemini|openai|anthropic|openrouter] [--brief-dir]',
  '  qa --id [--brief-dir]',
  '  approve --id --reviewer [--notes]',
  '  reject --id --reviewer --notes [--final]',
  '  export --id [--brief-dir] [--dry-run] [--push-webtrah] [--handoff-reelcraft] [--force]',
  '  mark-published --id --url',
  '  status [--id]',
  '  calendar',
  '',
  'Global flag: --json (emit machine-readable JSON output)',
].join('\n');

function parseTargets(raw: string): ContentTarget[] {
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const valid: ContentTarget[] = [];
  for (const part of parts) {
    if (part !== 'webtrah-blog' && part !== 'reelcraft-episode') {
      throw new Error(`Invalid target "${part}". Allowed: webtrah-blog, reelcraft-episode`);
    }
    valid.push(part);
  }
  if (valid.length === 0) {
    throw new Error('At least one target is required');
  }
  return valid;
}

export async function runCli(
  argv: readonly string[],
  options: CliRuntimeOptions = {},
): Promise<number> {
  const cwd = options.cwd ?? process.cwd();
  const env = options.env ?? process.env;
  const out = options.stdout ?? ((line: string) => console.log(line));
  const errOut = options.stderr ?? ((line: string) => console.error(line));

  const { command, flags } = parseCliArgs(argv);
  const jsonMode = getBooleanFlag(flags, 'json');

  if (command === 'help' || getBooleanFlag(flags, 'help')) {
    out(HELP_TEXT);
    return 0;
  }

  const dbPathRaw = env.CONTENTFORGE_DB_PATH?.trim() || path.join('workspace', 'contentforge.sqlite');
  const dbPath = dbPathRaw === ':memory:' ? ':memory:' : path.resolve(cwd, dbPathRaw);
  const db = openDatabase({ dbPath });

  const emit = (payload: unknown, humanMessage: string): void => {
    if (jsonMode) {
      out(JSON.stringify(payload, null, 2));
    } else {
      out(humanMessage);
    }
  };

  try {
    const applied = runMigrations(db);
    const clusterRepo = new ClusterRepository(db);
    const contentRepo = new ContentRepository(db);

    switch (command) {
      case 'init': {
        emit(
          { ok: true, dbPath, newlyAppliedMigrations: applied },
          `Initialized Contentforge SQLite WAL store at ${dbPath} (migrations applied: ${applied.length}).`,
        );
        return 0;
      }

      case 'cluster:add': {
        const id = requireStringFlag(flags, 'id');
        const product = requireStringFlag(flags, 'product') as ClusterProduct;
        if (product !== 'webtrah' && product !== 'reelcraft' && product !== 'shared') {
          throw new Error('product must be webtrah, reelcraft, or shared');
        }
        const name = requireStringFlag(flags, 'name');
        const pillarKeyword = requireStringFlag(flags, 'pillar');
        const description = getStringFlag(flags, 'description') ?? name;

        const record = clusterRepo.upsertCluster({
          id,
          product,
          name,
          pillarKeyword,
          description,
        });
        emit(record, `Saved topic cluster "${record.id}" (${record.product}): ${record.pillarKeyword}`);
        return 0;
      }

      case 'cluster:list': {
        const product = getStringFlag(flags, 'product') as ClusterProduct | undefined;
        const clusters = clusterRepo.listClusters(product);
        const summary =
          clusters.length === 0
            ? 'No topic clusters registered.'
            : clusters
                .map((c) => `- ${c.id} [${c.product}] "${c.pillarKeyword}" (${c.name})`)
                .join('\n');
        emit({ clusters }, summary);
        return 0;
      }

      case 'cluster:check': {
        const keyword = requireStringFlag(flags, 'keyword');
        const slug = getStringFlag(flags, 'slug');
        const targetsRaw = getStringFlag(flags, 'targets');
        const targets = targetsRaw ? parseTargets(targetsRaw) : undefined;

        const result = checkCannibalization(db, {
          slug,
          primaryKeyword: keyword,
          targets,
        });

        const statusLine =
          result.blockers.length > 0
            ? `BLOCKED (${result.blockers.length} exact collision(s))`
            : result.warnings.length > 0
              ? `WARNING (${result.warnings.length} high-overlap item(s), max ${Math.round(result.maxSimilarity * 100)}%)`
              : 'CLEAR (no duplicate or cannibalization overlap detected)';

        emit(result, `Cluster check for "${keyword}": ${statusLine}`);
        return result.blockers.length > 0 ? 1 : 0;
      }

      case 'brief:new': {
        const id = requireStringFlag(flags, 'id');
        const clusterId = requireStringFlag(flags, 'cluster');
        const intent = (getStringFlag(flags, 'intent') ?? 'heritage-education') as ContentBrief['intent'];
        const targets = parseTargets(requireStringFlag(flags, 'targets'));
        const primaryKeyword = requireStringFlag(flags, 'keyword');
        const scheduledDate = getStringFlag(flags, 'scheduled') ?? null;

        if (!clusterRepo.getClusterById(clusterId)) {
          throw new Error(`Cluster "${clusterId}" not found. Register it first via cluster:add.`);
        }

        const cannib = checkCannibalization(db, { slug: id, primaryKeyword, targets });
        if (cannib.blockers.length > 0) {
          throw new Error(
            `Cannot create brief "${id}": ${cannib.blockers[0]?.reason} collision with "${cannib.blockers[0]?.existingBriefId}"`,
          );
        }

        const briefDir = resolveBriefDirectory(cwd, id, getStringFlag(flags, 'brief-dir'));
        fs.mkdirSync(path.join(briefDir, 'projections', 'reelcraft'), { recursive: true });

        const scaffold: ContentBrief = ContentBriefSchema.parse({
          schemaVersion: '1.0',
          id,
          clusterId,
          intent,
          targets,
          language: 'id',
          primaryKeyword,
          secondaryKeywords: [],
          audiencePersona: 'Pembaca dan penonton Indonesia yang mencari panduan praktis dan akurat',
          coreThesis: `Panduan ringkas dan terverifikasi mengenai ${primaryKeyword}.`,
          scheduledDate,
          claims: [
            {
              id: 'claim-01',
              category: intent.startsWith('affiliate') ? 'product-spec' : 'historical-cultural',
              statement: `Fakta inti untuk topik ${primaryKeyword} menunggu verifikasi sumber primer.`,
              sourceType: 'unverified-note',
              sourceRef: null,
              verified: false,
              verifiedBy: null,
              verifiedAt: null,
            },
          ],
          ...(targets.includes('webtrah-blog')
            ? {
                webtrahPlan: {
                  category: 'panduan-silsilah',
                  desiredWordCount: 1200,
                  internalLinkTargets: ['/panduan'],
                  includeFaq: true,
                },
              }
            : {}),
          ...(targets.includes('reelcraft-episode')
            ? {
                reelcraftPlans: [
                  {
                    episodeId: id,
                    brandId: intent.startsWith('affiliate') ? 'studio-slate' : 'editorial-paper',
                    archetype:
                      intent === 'affiliate-comparison'
                        ? 'vs-comparison'
                        : intent === 'affiliate-review'
                          ? 'spec-breakdown'
                          : 'explainer-hook',
                    visualStyle: intent.startsWith('affiliate') ? 'clean-showcase' : 'neo-window',
                    funnelStage: intent.startsWith('affiliate')
                      ? 'mofu-comparison'
                      : 'tofu-education',
                    angle: `Ringkasan praktis ${primaryKeyword}`,
                    voiceoverSource: 'human',
                    ctaType: intent.startsWith('affiliate') ? 'link-bio' : 'none',
                  },
                ],
              }
            : {}),
        });

        const briefPath = resolveSafeChildPath(briefDir, 'brief.json');
        const notesPath = resolveSafeChildPath(briefDir, 'notes.md');
        fs.writeFileSync(briefPath, `${JSON.stringify(scaffold, null, 2)}\n`, 'utf8');
        if (!fs.existsSync(notesPath)) {
          fs.writeFileSync(
            notesPath,
            `# Research Notes: ${id}\n\n- Tambahkan tautan sumber primer atau catatan riset di sini.\n`,
            'utf8',
          );
        }

        const loaded = loadBriefWorkspace(briefDir);
        const synced = syncBriefToDatabase(db, loaded, cwd);

        emit(
          { id, briefPath, status: synced.status, warnings: cannib.warnings },
          `Scaffolded brief "${id}" at ${briefPath} (status: ${synced.status}).`,
        );
        return 0;
      }

      case 'brief:sync': {
        const id = requireStringFlag(flags, 'id');
        const briefDir = resolveBriefDirectory(cwd, id, getStringFlag(flags, 'brief-dir'));
        const loaded = loadBriefWorkspace(briefDir);
        const synced = syncBriefToDatabase(db, loaded, cwd);
        emit(
          { id, contentHash: loaded.contentHash, ...synced },
          `Synced brief "${id}" (status: ${synced.status}, invalidatedApproval: ${String(synced.invalidated)}).`,
        );
        return 0;
      }

      case 'packet': {
        const id = requireStringFlag(flags, 'id');
        const briefDir = resolveBriefDirectory(cwd, id, getStringFlag(flags, 'brief-dir'));
        const loaded = loadBriefWorkspace(briefDir);
        const researchProvider = new LocalNotesResearchProvider();
        const notes = await researchProvider.gather(loaded.brief.primaryKeyword, {
          notesPath: loaded.notesPath,
        });
        const packet = buildContextPacket({
          brief: loaded.brief,
          db,
          researchNotes: notes,
          briefDirRelative: path.relative(cwd, briefDir),
        });

        const format = getStringFlag(flags, 'format') ?? (jsonMode ? 'json' : 'md');
        if (format === 'json' || jsonMode) {
          out(JSON.stringify(packet, null, 2));
        } else {
          out(formatContextPacketMarkdown(packet));
        }
        return 0;
      }

      case 'project': {
        const id = requireStringFlag(flags, 'id');
        const mode = getStringFlag(flags, 'mode') ?? 'agent';
        const briefDir = resolveBriefDirectory(cwd, id, getStringFlag(flags, 'brief-dir'));
        const loaded = loadBriefWorkspace(briefDir);
        const researchProvider = new LocalNotesResearchProvider();
        const notes = await researchProvider.gather(loaded.brief.primaryKeyword, {
          notesPath: loaded.notesPath,
        });
        const packet = buildContextPacket({
          brief: loaded.brief,
          db,
          researchNotes: notes,
          briefDirRelative: path.relative(cwd, briefDir),
        });

        if (mode === 'agent') {
          emit(
            {
              mode: 'agent',
              briefId: id,
              expectedOutputs: packet.expectedOutputs,
              packetMarkdown: formatContextPacketMarkdown(packet),
            },
            formatContextPacketMarkdown(packet),
          );
          return 0;
        }

        if (mode !== 'llm') {
          throw new Error(`Unsupported project mode "${mode}". Use --mode=agent or --mode=llm.`);
        }

        const providerId = (getStringFlag(flags, 'provider') ??
          env.CONTENTFORGE_LLM_PROVIDER ??
          'gemini') as LlmProviderId;
        const adapter = getLlmProvider(providerId);
        const packetMd = formatContextPacketMarkdown(packet);
        const writtenFiles: string[] = [];

        if (loaded.brief.targets.includes('webtrah-blog')) {
          const generated = await generateValidatedJson<WebtrahArticle>({
            adapter,
            schema: WebtrahArticleSchema,
            env,
            fetchImpl: options.fetchImpl,
            request: {
              responseFormat: 'json',
              systemPrompt:
                'You are an Indonesian Warm Archival Heritage editor for Webtrah. Output strictly valid WebtrahArticle v1.0 JSON with status="draft", zero em dashes, and verified routes only.',
              userPrompt: `Produce a complete WebtrahArticle v1.0 JSON from this packet:\n\n${packetMd}`,
            },
          });

          const outPath = resolveSafeChildPath(briefDir, 'projections', 'webtrah-article.json');
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(outPath, `${JSON.stringify(generated.data, null, 2)}\n`, 'utf8');
          writtenFiles.push(outPath);
        }

        if (loaded.brief.targets.includes('reelcraft-episode')) {
          for (const plan of loaded.brief.reelcraftPlans ?? []) {
            const generated = await generateValidatedJson<ReelcraftEpisode>({
              adapter,
              schema: ReelcraftEpisodeSchema,
              env,
              fetchImpl: options.fetchImpl,
              request: {
                responseFormat: 'json',
                systemPrompt:
                  'You are a concise Indonesian short-form video scriptwriter for Reelcraft. Output strictly valid ReelcraftEpisode v1.0 JSON with zero em dashes, audio.voiceoverFile=null, and productClaimsVerified=false when claims are unverified.',
                userPrompt: `Produce a ReelcraftEpisode v1.0 JSON for episodeId="${plan.episodeId}" (archetype="${plan.archetype}", brandId="${plan.brandId}", angle="${plan.angle}"):\n\n${packetMd}`,
              },
            });

            const allBriefClaimsVerified = loaded.brief.claims.every(
              (c) => c.category === 'editorial-opinion' || c.verified,
            );
            const safeEpisode: ReelcraftEpisode = {
              ...generated.data,
              provenance: {
                ...generated.data.provenance,
                productClaimsVerified: allBriefClaimsVerified
                  ? generated.data.provenance.productClaimsVerified
                  : false,
              },
            };

            const outPath = resolveSafeChildPath(
              briefDir,
              'projections',
              'reelcraft',
              `${plan.episodeId}.json`,
            );
            fs.mkdirSync(path.dirname(outPath), { recursive: true });
            fs.writeFileSync(outPath, `${JSON.stringify(safeEpisode, null, 2)}\n`, 'utf8');
            writtenFiles.push(outPath);
          }
        }

        const refreshed = loadBriefWorkspace(briefDir);
        syncBriefToDatabase(db, refreshed, cwd);
        emit(
          { mode: 'llm', provider: providerId, briefId: id, writtenFiles },
          `Projected ${writtenFiles.length} file(s) using ${providerId}. Run "cf qa --id=${id}" next.`,
        );
        return 0;
      }

      case 'qa': {
        const id = requireStringFlag(flags, 'id');
        const briefDir = resolveBriefDirectory(cwd, id, getStringFlag(flags, 'brief-dir'));
        const loaded = loadBriefWorkspace(briefDir);
        syncBriefToDatabase(db, loaded, cwd);

        const report = evaluateQualityGate({
          brief: loaded.briefRaw,
          webtrahArticle: loaded.webtrahArticleRaw,
          reelcraftEpisodes: loaded.reelcraftEpisodesRaw,
          db,
        });

        recordQaRun(db, report);
        const qaReportPath = resolveSafeChildPath(briefDir, 'qa-report.json');
        fs.writeFileSync(qaReportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

        const summary = [
          `Quality Gate for "${id}": ${report.passed ? 'PASSED' : 'FAILED'} (score: ${report.score}/100, blockers: ${report.blockers.length}, warnings: ${report.warnings.length})`,
          ...report.blockers.map((b) => `  [BLOCKER ${b.ruleId}] ${b.path}: ${b.message}`),
          ...report.warnings.map((w) => `  [WARN ${w.ruleId}] ${w.path}: ${w.message}`),
        ].join('\n');

        emit(report, summary);
        return report.passed ? 0 : 1;
      }

      case 'approve': {
        const id = requireStringFlag(flags, 'id');
        const reviewer = requireStringFlag(flags, 'reviewer');
        const notes = getStringFlag(flags, 'notes') ?? null;

        const approval = approveBrief(db, { briefId: id, reviewer, notes });
        emit(
          approval,
          `Approved brief "${id}" (approvalId: ${approval.id}, reviewer: ${approval.reviewer}).`,
        );
        return 0;
      }

      case 'reject': {
        const id = requireStringFlag(flags, 'id');
        const reviewer = requireStringFlag(flags, 'reviewer');
        const notes = requireStringFlag(flags, 'notes') ?? 'Revision requested';
        const finalReject = getBooleanFlag(flags, 'final');

        const rejection = rejectBrief(db, {
          briefId: id,
          reviewer,
          notes,
          finalReject,
        });
        emit(
          rejection,
          `Rejected brief "${id}" (reviewer: ${rejection.reviewer}, final: ${String(finalReject)}).`,
        );
        return 0;
      }

      case 'export': {
        const id = requireStringFlag(flags, 'id');
        const briefDir = resolveBriefDirectory(cwd, id, getStringFlag(flags, 'brief-dir'));
        const loaded = loadBriefWorkspace(briefDir);
        const dryRun = getBooleanFlag(flags, 'dry-run');
        const pushWebtrah = getBooleanFlag(flags, 'push-webtrah');
        const handoffReelcraft = getBooleanFlag(flags, 'handoff-reelcraft');
        const force = getBooleanFlag(flags, 'force');

        const webtrahArticle = loaded.webtrahArticleRaw
          ? WebtrahArticleSchema.parse(loaded.webtrahArticleRaw)
          : undefined;
        const reelcraftEpisodes = loaded.reelcraftEpisodesRaw.map((ep) =>
          ReelcraftEpisodeSchema.parse(ep),
        );

        const outRootDir = path.resolve(cwd, getStringFlag(flags, 'out-dir') ?? 'out');

        const result = await exportContentCascade({
          db,
          brief: loaded.brief,
          webtrahArticle,
          reelcraftEpisodes,
          outRootDir,
          dryRun,
          pushWebtrah,
          webtrahPushConfig: pushWebtrah
            ? {
                apiUrl: env.WEBTRAH_BLOG_API_URL?.trim() ?? '',
                apiToken: env.WEBTRAH_BLOG_API_TOKEN?.trim() ?? '',
              }
            : undefined,
          handoffReelcraft,
          reelcraftRootDir: getStringFlag(flags, 'reelcraft-root') ?? env.REELCRAFT_ROOT?.trim(),
          forceReelcraftOverwrite: force,
          fetchImpl: options.fetchImpl,
        });

        emit(
          result,
          `Export ${dryRun ? '(dry-run) ' : ''}complete for "${id}" (webtrah: ${result.webtrahBundle ? result.webtrahBundle.outputDir : 'skipped'}, reelcraft bundles: ${result.reelcraftBundles.length}, workspace handoffs: ${result.reelcraftWorkspaceHandoffs.length}).`,
        );
        return 0;
      }

      case 'mark-published': {
        const id = requireStringFlag(flags, 'id');
        const url = requireStringFlag(flags, 'url');
        markPublished(db, id, url);
        emit({ id, status: 'PUBLISHED', liveUrl: url }, `Marked "${id}" as PUBLISHED at ${url}.`);
        return 0;
      }

      case 'status': {
        const id = getStringFlag(flags, 'id');
        if (id) {
          const item = contentRepo.getContentItemById(id);
          if (!item) {
            throw new Error(`Content item not found: ${id}`);
          }
          const latestQa = getLatestQaRun(db, id);
          const latestApproval = getLatestApproval(db, id);
          const projections = contentRepo.listProjectionsByBriefId(id);
          emit(
            { item, latestQa, latestApproval, projections },
            `${item.id} [${item.status}] targets=${item.targets.join(',')} qa=${latestQa ? `${latestQa.score}/100` : 'none'} approval=${latestApproval?.decision ?? 'none'}`,
          );
          return 0;
        }

        const items = contentRepo.listContentItems();
        const summary =
          items.length === 0
            ? 'No content items tracked.'
            : items
                .map(
                  (item) =>
                    `- ${item.id} [${item.status}] (${item.targets.join(', ')}) keyword="${item.primaryKeyword}"`,
                )
                .join('\n');
        emit({ items }, summary);
        return 0;
      }

      case 'calendar': {
        const items = contentRepo
          .listContentItems()
          .filter((item) => item.status !== 'ARCHIVED')
          .sort((a, b) => (a.scheduledDate ?? '9999-99-99').localeCompare(b.scheduledDate ?? '9999-99-99'));
        const summary =
          items.length === 0
            ? 'Editorial calendar is empty.'
            : items
                .map(
                  (item) =>
                    `${item.scheduledDate ?? 'UNSCHEDULED'} | ${item.status.padEnd(10)} | ${item.id} (${item.targets.join('+')})`,
                )
                .join('\n');
        emit({ calendar: items }, summary);
        return 0;
      }

      default:
        throw new Error(`Unknown command "${command}". Run "cf --help" for usage.`);
    }
  } catch (error) {
    const cleanMessage = redactError(error);
    if (jsonMode) {
      out(JSON.stringify({ ok: false, error: cleanMessage }, null, 2));
    } else {
      errOut(`Error: ${cleanMessage}`);
    }
    return 1;
  } finally {
    db.close();
  }
}

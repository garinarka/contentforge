---
task_id: BUNDLE-001
status: DONE
priority: P0
phase: Phase 1 - Foundation, SQLite WAL State & Canonical Contracts
included_backlog_ids:
  - FOUND-001
  - FOUND-002
  - STATE-001
  - CONTRACT-001
  - CONTRACT-002
  - CONTRACT-003
---

# Task BUNDLE-001

## 1. Objective

Bootstrap the Contentforge Node.js v24 + TypeScript strict + `zod@4.6.7` + ESLint + Vitest engineering foundation (`FOUND-001`, `FOUND-002`), implement the local-first `node:sqlite` WAL state store with deterministic migrations and repositories (`STATE-001`), and implement all four canonical runtime Zod v4 contracts (`ContentBriefSchema`, `QualityReportSchema`, `WebtrahArticleSchema`, and exact Reelcraft `EpisodeSchema` v1.0 parity) alongside security helpers and automated unit tests (`CONTRACT-001`, `CONTRACT-002`, `CONTRACT-003`).

This bundle establishes the strict, type-safe, zero-drift backbone that Phase 2 (Lifecycle State Machine, Quality Gate & Channel Adapters) and Phase 3 (Hybrid AI, Unified CLI & Reference Samples) build on cleanly.

## 2. Authoritative References

- **Requirements:** `FR-001`, `FR-003`, `FR-005`, `FR-006`, `FR-008`, `FR-011`, `NFR-001`, `NFR-002`, `NFR-004`, `NFR-005`
- **Domain, Editorial & Compliance Rules:** `DOM-TopicCluster`, `DOM-ContentBrief`, `DOM-ClaimRecord`, `EDIT-002`, `EDIT-006`, `EDIT-007`, `FACT-001`, `FACT-003`, `FACT-004`, `FACT-005`, `FACT-006`
- **Accepted ADRs:** `ADR-0001` (Local-First TS CLI & `node:sqlite` WAL), `ADR-0002` (Hub-and-Spoke COPE), `ADR-0003` (Zod v4 Strict Contracts & Reelcraft v1.0 Parity)
- **Specs:** `docs/03-architecture/PIPELINE_ARCHITECTURE.md`, `docs/04-content-contracts/CONTENT_BRIEF_CONTRACT.md`, `docs/04-content-contracts/WEBTRAH_BLOG_CONTRACT.md`, `docs/04-content-contracts/REELCRAFT_BRIDGE_CONTRACT.md`, `docs/06-quality/QUALITY_GATE_AND_QA_BASELINE.md`

## 3. Selected Skills

- `antislop` + `antislop-code` (`~/.gemini/config/skills/`): Zero em dashes (`\u2014`) across all source, tests, and docs; concise non-narrating code comments focused strictly on invariants, parity constraints, and security boundaries.
- `security-audit` (`~/.gemini/config/skills/`, guidance mode): Canonical path-containment and symlink-escape protection in `src/security/path-guard.ts`, secret redaction in `src/security/redaction.ts`, and `.env` hygiene verification in `scripts/verify-hygiene.ts`.

## 4. Scope & Exclusions

### In Scope
1. **Workspace, Tooling & Security Helpers (`FOUND-001`, `FOUND-002`):**
   - `package.json` with Tier A dependencies only: `zod` pinned strictly at `4.6.7`, `typescript`, `tsx`, `vitest`, `eslint`, `@eslint/js`, `typescript-eslint`, `@types/node` (using Node 24 built-in `node:sqlite`, `node:crypto`, and native `fetch()`).
   - `tsconfig.json` (`strict: true`, `noUncheckedIndexedAccess: true`, `module: "NodeNext"`, `moduleResolution: "NodeNext"`, `noEmit: true`).
   - `eslint.config.mjs` (flat config enforcing strict TypeScript lint rules).
   - `vitest.config.ts`.
   - `.env.example` documenting optional local database path, `REELCRAFT_ROOT`, Webtrah Draft API credentials, and optional BYOK LLM keys (zero real secrets).
   - `src/security/path-guard.ts`: Canonical absolute path resolution and containment check (`assertWithinRoot`, `resolveSafeChildPath`) rejecting `..` traversal, null bytes, and symlink escapes outside allowed roots.
   - `src/security/redaction.ts`: Deterministic redaction helper (`redactSecrets`) scrubbing Bearer tokens, API key patterns (`sk-*`, `AIza*`, `sk-ant-*`, `sk-or-*`, `gho_*`), and `?key=` query params before logging or error reporting.
   - `scripts/verify-hygiene.ts`: Verifies zero Unicode em dashes (`\u2014`) across tracked docs/source/tests, verifies `.env` and `workspace/` are untracked, and scans for accidental committed API key patterns.
   - `npm run verify` script wiring active Phase 1 stages (`typecheck`, `lint`, `test`, `verify:hygiene`).
2. **Local SQLite WAL State Store & Core Repositories (`STATE-001`):**
   - `src/state/db.ts`: Opens `node:sqlite` (`DatabaseSync`) with `PRAGMA journal_mode = WAL;` (for file-backed DBs) and `PRAGMA foreign_keys = ON;`, supporting both file paths and `:memory:` for deterministic tests.
   - `src/state/migrations.ts`: Idempotent numbered migration runner applying `001_initial` (`schema_migrations`, `topic_clusters`, `content_items`, `cascade_projections`, `claims`, `qa_runs`, `approvals`, `exports`) matching `PIPELINE_ARCHITECTURE.md` Section 4.
   - `src/state/cluster.repo.ts`: CRUD & lookup queries for `topic_clusters` (`upsertCluster`, `getClusterById`, `listClusters`, `findByNormalizedPillar`).
   - `src/state/content.repo.ts`: Core persistence for `content_items`, `claims`, and `cascade_projections` (`upsertContentItem`, `getContentItemById`, `listContentItems`, `replaceClaims`, `getClaimsByBriefId`, `upsertProjection`, `listProjectionsByBriefId`).
   - `src/state/index.ts` clean barrel export.
3. **Canonical Zod v4 Contracts (`CONTRACT-001`, `CONTRACT-002`, `CONTRACT-003`):**
   - `src/contracts/hygiene.ts`: Recursive deep scanner (`findEmDashes`) reporting exact dotted paths for any `\u2014` occurrence.
   - `src/contracts/brief.schema.ts`: `ClaimRecordSchema`, `WebtrahPlanSchema`, `ReelcraftPlanSchema`, `ContentBriefSchema` v1.0 enforcing target-plan consistency, unique claim IDs, `verified => sourceRef & verifiedBy`, unique cascade `episodeId` values, and zero em dashes.
   - `src/contracts/quality.schema.ts`: `QualityFindingSchema`, `QualityMetricsSchema`, `QualityReportSchema` v1.0 enforcing `passed === (blockers.length === 0 && score >= 80)`.
   - `src/contracts/webtrah.schema.ts`: `WebtrahArticleSchema` v1.0 locking `status: z.literal('draft')`, `canonicalPath === "/blog/" + slug`, zero `# ` H1 in `bodyMarkdown`, at least 2 `## ` headings, no skipped heading levels (`H2 -> H4`), verified route format checks, and zero em dashes.
   - `src/contracts/reelcraft.schema.ts`: Exact parity mirror of Reelcraft `EpisodeSchema` v1.0 (`CaptionWordSchema`, `CaptionCueSchema`, `CaptionCueListSchema`, `CaptionsBlockSchema`, `ProvenanceSchema`, `HookSchema`, `MediaSlotSchema`, discriminated-union `SceneBeatSchema` for `explainer-hook`, `vs-comparison`, `spec-breakdown`, `AudioPlanSchema`, `AffiliateOfferSchema`, `computePlannedDurationSec`, `ReelcraftEpisodeSchema`), enforcing every invariant in `REELCRAFT_BRIDGE_CONTRACT.md` plus zero em dashes.
   - `src/contracts/index.ts` clean barrel export.
4. **Automated Test Suite (`tests/`):**
   - `tests/security.test.ts` (path traversal, symlink escape rejection, secret redaction)
   - `tests/state.sqlite.test.ts` (idempotent migrations, FK enforcement, cluster/content/claim/projection CRUD)
   - `tests/brief.schema.test.ts` (`ContentBriefSchema` + `QualityReportSchema` positive & negative cases)
   - `tests/webtrah.schema.test.ts` (`WebtrahArticleSchema` draft lock, canonical path, heading rules, em-dash ban)
   - `tests/reelcraft.schema.test.ts` (strict parity against all Reelcraft v1.0 invariants: 3 archetypes, caption overlap tolerance `0.05s`, `42` char cap, `65` char hook cap, `10..90s` duration, `ttsProvider` check, `bgmDuckedVolume <= bgmVolume`, em-dash ban)

### Out of Scope (Explicitly Deferred to Phase 2 & Phase 3)
- Lifecycle state-machine transition engine & SHA-256 approval invalidation (`STATE-002`, Phase 2).
- Keyword normalization & Jaccard cannibalization checker (`STATE-003`, Phase 2).
- Deterministic Quality Gate runner (`QA-001`, `QA-002`, Phase 2).
- Webtrah bundle/JSON-LD/Draft-Only HTTP client and Reelcraft bundle/workspace handoff adapters (`ADAPTER-001..003`, Phase 2).
- Hybrid AI context packet, BYOK LLM adapters, unified `cf` CLI, and reference sample cascade smoke pipeline (`AI-*`, `CLI-*`, `QA-003`, `OPS-001`, Phase 3).
- Any Tier C dependencies (web frameworks, external DB drivers, ORMs, LangChain/CrewAI, social auto-posters).

## 5. Allowed & Protected Paths

- **Allowed Paths (Create/Modify):**
  - `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `.env.example`
  - `src/security/**`
  - `src/state/**`
  - `src/contracts/**`
  - `scripts/verify-hygiene.ts`
  - `tests/**`
  - `docs/10-planning/tasks/BUNDLE-001.md`, `docs/10-planning/BACKLOG.md`, `PROJECT_STATE.md`, `SESSION_HANDOFF.md`
- **Protected Paths (Do Not Modify Without New Human Approval):**
  - `AGENTS.md`, `README.md`, `docs/00-product/**`, `docs/01-requirements/**`, `docs/02-domain/**`, `docs/03-architecture/**`, `docs/04-content-contracts/**`, `docs/05-ai-adapters/**`, `docs/06-quality/**`, `docs/07-operations/**`, `docs/08-decisions/**`, `docs/09-ai/**`, `.agents/**`

## 6. Dependencies, Assumptions & Trade-offs

- **Dependencies:** Tier A only (`zod@4.6.7`, `typescript`, `tsx`, `vitest`, `eslint`, `@eslint/js`, `typescript-eslint`, `@types/node`). Zero Tier B or Tier C packages introduced.
- **Node 24 Built-in SQLite (`node:sqlite`):** Workstation runs Node `v24.21.0`, which ships `node:sqlite` natively. Note that Node 24 may print an experimental warning once per process on stderr when importing `node:sqlite`; this is benign and avoids all `better-sqlite3` C++ native build fragility.
- **Trade-off (Progressive `npm run verify`):** In Phase 1, `npm run verify` runs the 4 active foundation stages (`typecheck`, `lint`, `test`, `verify:hygiene`). `validate:contracts` and `verify:pipeline` will be wired into `npm run verify` in Phase 2/3 once sample fixtures and adapters exist, avoiding empty no-op stubs.
- **Risk & Mitigation (Reelcraft Parity Drift):** If Reelcraft v1.0 schema rules are mirrored loosely, exported `episode.json` files could fail `reelcraft`'s real validator. Mitigated by aligning `src/contracts/reelcraft.schema.ts` field-by-field against `/home/garin/projects/reelcraft/src/schema/episode.schema.ts` and `caption.schema.ts`, backed by comprehensive positive/negative Vitest parity tests.
- **Risk & Mitigation (Symlink Traversal on Future Handoffs):** Simple `path.resolve` checks can be bypassed by symlinks inside a target directory. Mitigated by resolving realpaths (`fs.realpathSync`) on existing parent prefixes in `src/security/path-guard.ts` and unit-testing symlink escape attempts in `tests/security.test.ts`.

## 7. Acceptance Criteria

- [x] `package.json`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, and `.env.example` exist and install cleanly via `npm install` with `zod` pinned to `4.6.7` and zero peer conflicts.
- [x] `src/security/path-guard.ts` blocks `..` traversal, null bytes, and symlink escapes; `src/security/redaction.ts` scrubs Bearer tokens, API keys, and `?key=` query strings.
- [x] `src/state/db.ts`, `migrations.ts`, `cluster.repo.ts`, and `content.repo.ts` initialize WAL SQLite cleanly, apply `001_initial` idempotently, enforce foreign keys, and pass repository CRUD tests.
- [x] `src/contracts/brief.schema.ts` and `quality.schema.ts` validate `ContentBrief` v1.0 and `QualityReport` v1.0, rejecting target-plan mismatches, unreferenced verified claims, duplicate IDs, inconsistent QA `passed` flags, and em dashes.
- [x] `src/contracts/webtrah.schema.ts` enforces `status === "draft"`, canonical path `/blog/<slug>`, no `# ` H1 in body, valid H2/H3 progression, and zero em dashes.
- [x] `src/contracts/reelcraft.schema.ts` matches Reelcraft `EpisodeSchema` v1.0 across all 3 archetypes, visual styles, caption constraints (`<= 42` chars, `0.05s` overlap guard), duration bounds (`10..90s`), audio ducking invariant, `ttsProvider` rule, and zero em dashes.
- [x] `scripts/verify-hygiene.ts` verifies zero em dashes across tracked repository files, confirms `.env` and `workspace/` are untracked, and scans for accidental committed secrets.
- [x] All Vitest suites in `tests/` pass via `npm run test`.
- [x] One fresh, uninterrupted run of `npm run verify` and `git diff --check` exits `0`.
- [x] State reconciliation completed (`BACKLOG.md`, `PROJECT_STATE.md`, `SESSION_HANDOFF.md`, `BUNDLE-001.md` marked `DONE`) and clean SSH-signed commits created locally without pushing.

## 8. Verification Commands

```bash
npm run verify
# Executes sequentially:
# 1. npm run typecheck       (tsc --noEmit)
# 2. npm run lint            (eslint .)
# 3. npm run test            (vitest run)
# 4. npm run verify:hygiene  (tsx scripts/verify-hygiene.ts)

git diff --check
```

## 9. Rollback Considerations

Because Phase 1 creates the initial greenfield foundation under `src/`, `scripts/`, and `tests/` without mutating protected Phase 0 governance specifications, rollback is cleanly achieved via `git revert` of the bundle commits with zero impact on Phase 0 documentation history.

---
task_id: BUNDLE-002
status: DONE
priority: P0
phase: Phase 2 - State Machine, Cannibalization Guard, Quality Gate & Channel Adapters
included_backlog_ids:
  - STATE-002
  - STATE-003
  - QA-001
  - QA-002
  - ADAPTER-001
  - ADAPTER-002
  - ADAPTER-003
---

# Task BUNDLE-002

## 1. Objective

Implement Contentforge's operational core: the content-hash-bound lifecycle state machine and human approval gate (`STATE-002`), the duplicate/keyword cannibalization guard (`STATE-003`), the deterministic Editorial/SEO/Anti-Slop/Compliance Quality Gate (`QA-001`, `QA-002`), the modular Webtrah Blog Adapter with Draft-Only HTTP push (`ADAPTER-001`), the Reelcraft Episode Adapter with path-guarded workspace handoff (`ADAPTER-002`), and the 1-to-Many COPE Cascade coordinator (`ADAPTER-003`).

This bundle completes the entire domain engine so Phase 3 (`BUNDLE-003`) can wire Hybrid AI adapters, the unified `cf` CLI, and reference sample fixtures cleanly on top of thoroughly tested modules.

## 2. Authoritative References

- **Requirements:** `FR-002`, `FR-004`, `FR-007`, `FR-008`, `FR-009`, `FR-010`, `FR-011`, `FR-012`, `FR-013`, `FR-014`, `FR-015`, `FR-016`, `FR-020`, `NFR-003`, `NFR-004`, `NFR-005`, `NFR-006`, `NFR-007`
- **Domain, Editorial & Compliance Rules:** `DOM-Lifecycle`, `DOM-CascadeLink`, `EDIT-001`..`EDIT-007`, `FACT-001`..`FACT-006`
- **Accepted ADRs:** `ADR-0002` (Hub-and-Spoke COPE), `ADR-0003` (Zod v4 & Reelcraft Parity), `ADR-0005` (Mandatory Human Approval Gate & Draft-Only Push), `ADR-0006` (Deterministic Quality & Anti-Slop Linter)
- **Specs:** `docs/02-domain/DOMAIN_MODEL.md`, `docs/02-domain/EDITORIAL_AND_SEO_RULES.md`, `docs/02-domain/COMPLIANCE_AND_FACT_INTEGRITY.md`, `docs/03-architecture/PIPELINE_ARCHITECTURE.md`, `docs/04-content-contracts/WEBTRAH_BLOG_CONTRACT.md`, `docs/04-content-contracts/REELCRAFT_BRIDGE_CONTRACT.md`, `docs/06-quality/QUALITY_GATE_AND_QA_BASELINE.md`

## 3. Selected Skills

- `antislop` + `antislop-copywriting` (`~/.gemini/config/skills/`): Aligns banned AI vocabulary, signposting openings, decorative heading emojis, and natural Indonesian prose rules inside `src/quality/antislop.ts` and `src/adapters/reelcraft/captions-builder.ts`.
- `antislop-code` (`~/.gemini/config/skills/`): Keeps source comments minimal and limited to state-machine invariants, parity rules, and security boundaries.
- `security-audit` (`~/.gemini/config/skills/`, guidance mode): Governs Draft-Only HTTP client token redaction and idempotency (`draft-push.client.ts`) plus canonical path containment and overwrite protection (`workspace-handoff.ts`).

## 4. Scope & Exclusions

### In Scope
1. **Content Lifecycle State Machine & Content-Hash Approval Gate (`STATE-002`):**
   - `src/state/lifecycle.ts`:
     - Deterministic canonical JSON SHA-256 `computeContentHash(payload)` (recursively sorted keys).
     - Strict transition validator (`ALLOWED_TRANSITIONS`) enforcing `IDEA -> RESEARCHED -> BRIEFED -> DRAFTED -> QA_PASSED -> APPROVED -> EXPORTED -> PUBLISHED`, `REJECTED`, and `ARCHIVED`.
     - `recordQaRun(db, report)`: persists immutable `qa_runs` row and advances status to `QA_PASSED` if passed (or `DRAFTED` if failed).
     - `approveBrief(db, input)`: requires latest `qa_runs` row matching current `content_hash` with `passed === 1`; inserts immutable `approvals` row and sets status `APPROVED`.
     - `rejectBrief(db, input)`: inserts `'rejected'` `approvals` row and transitions status to `DRAFTED` or `REJECTED`.
     - `syncContentHash(db, briefId, newHash)`: if `content_hash` changed while status is `QA_PASSED`, `APPROVED`, or `EXPORTED`, automatically invalidates stale approval and regresses status to `DRAFTED`.
     - `assertApprovedForExport(db, briefId, currentHash)`: fails closed unless status is `APPROVED`/`EXPORTED` AND latest approval matches `currentHash` with `decision === 'approved'`.
     - `recordExport(db, input)` and `markPublished(db, briefId, liveUrl)`.
2. **Keyword Normalization & Cannibalization Guard (`STATE-003`):**
   - `src/state/cannibalization.ts`:
     - `normalizeKeyword`, `tokenizeKeyword` (strips punctuation and common Indonesian/English stopwords), `computeJaccardSimilarity`.
     - `checkCannibalization(db, candidate)`: detects exact slug collision (`BLOCKER`), exact normalized primary keyword collision on overlapping targets (`BLOCKER`), and token Jaccard similarity `>= 0.60` (`WARNING`).
3. **Deterministic Quality Gate & Anti-Slop Linter (`QA-001`, `QA-002`):**
   - `src/quality/antislop.ts`: scans Indonesian & English banned AI-slop openings, empty AI buzzwords, and heading decoration emojis, returning structured `QualityFinding[]` with score deductions (`-10` opening slop, `-5` body slop).
   - `src/quality/seo-linter.ts`: evaluates Webtrah word count (`< 450` blocker `QA-BLK-006`, `450..799` warning `-5`), heading integrity (`H1 === 0`, `H2 >= 2`, no skipped levels), `seoTitle` (`30..65` warning `-5`) & `metaDescription` (`110..160` warning `-5`), primary keyword presence in `seoTitle` & opening paragraph, and verified internal links (`QA-BLK-007`) against `APPROVED_WEBTRAH_STATIC_ROUTES` plus registered Webtrah `/blog/<slug>` items.
   - `src/quality/compliance-gate.ts`: enforces `QA-BLK-003` (all non-opinion claims `verified === true` with valid `sourceRef`), `QA-BLK-009` (`ReelcraftEpisodeSchema` v1.0 parity), `QA-BLK-010` (`productClaimsVerified === true` and non-empty `disclosureText` when `ctaType !== 'none'`, `ttsProvider` check), plus pacing warning (`> 60s`) and balanced `honestCaveat`/`whoShouldSkip` checks.
   - `src/quality/runner.ts`: pure deterministic `evaluateQualityGate(input)` executing `QA-BLK-001`..`QA-BLK-010` and scored warnings, returning a `QualityReportSchema`-validated `QualityReport` (`passed = blockers.length === 0 && score >= 80`).
   - `src/quality/index.ts`.
4. **Webtrah Blog Adapter & Draft-Only Push (`ADAPTER-001`):**
   - `src/adapters/webtrah/jsonld-builder.ts`: generates valid Schema.org JSON-LD `@graph` (`Article`, `BreadcrumbList`, and `FAQPage` when `faqItems` is non-empty).
   - `src/adapters/webtrah/bundle-builder.ts`: serializes clean YAML frontmatter (`status: draft`) + Markdown (`article.md`), `article.json`, `seo-schema.json`, `internal-links.json`, and `export-manifest.json` into `out/webtrah/<slug>/` via `resolveSafeChildPath`.
   - `src/adapters/webtrah/draft-push.client.ts`: sends authenticated Draft-Only HTTP POST via native `fetch()` with `Authorization: Bearer`, `Idempotency-Key`, strict `status: "draft"` re-assertion, `--dry-run` preview mode (zero network calls, redacted token), explicit timeout (`30s`), and `redactError` sanitization on failures.
5. **Reelcraft Episode Adapter & Safe Workspace Handoff (`ADAPTER-002`):**
   - `src/adapters/reelcraft/script-builder.ts`: builds paced Indonesian `voiceover-script.md` with scene beat timestamps and word-count pacing estimate.
   - `src/adapters/reelcraft/captions-builder.ts`: builds `social-captions.md` for TikTok, Instagram Reels, YouTube Shorts, and Shopee Video with honest `#afiliasi` disclosure when `ctaType !== 'none'` and zero em dashes.
   - `src/adapters/reelcraft/manifest-builder.ts`: builds `handoff-manifest.json` computing `shopeeAiToggleRequired = (voiceoverSource !== 'human' || visualSource === 'ai-assisted')`, approval audit metadata, and exact next Reelcraft CLI commands.
   - `src/adapters/reelcraft/workspace-handoff.ts`: writes bundle to `out/reelcraft/<episode-id>/` and implements safe cross-repo handoff to `<REELCRAFT_ROOT>/content/episodes/<episode-id>/` (canonical containment via `resolveSafeChildPath`, creates `assets/` directory, blocks overwrite unless `force: true`).
6. **1-to-Many COPE Cascade Coordinator (`ADAPTER-003`):**
   - `src/adapters/cascade.ts`: coordinates exporting all targets of a `ContentBrief` (Webtrah article + 1..N Reelcraft episodes), enforcing `assertApprovedForExport` (unless `dryRun: true`), recording every export in SQLite `exports`, and advancing status to `EXPORTED` on live success.
   - `src/adapters/index.ts`.
7. **Automated Test Suite (`tests/`):**
   - `tests/lifecycle.test.ts`
   - `tests/cannibalization.test.ts`
   - `tests/quality.gate.test.ts`
   - `tests/webtrah.adapter.test.ts`
   - `tests/reelcraft.adapter.test.ts`

### Out of Scope (Explicitly Deferred to Phase 3 `BUNDLE-003`)
- Agent-Driven context packet compiler (`cf packet`) and `local-notes` research provider (`AI-001`, `AI-003`).
- Pluggable BYOK LLM provider adapters (`gemini`, `openai`, `anthropic`, `openrouter`) (`AI-002`).
- Unified `cf` CLI entry & subcommands (`CLI-001`, `CLI-002`).
- Reference sample fixtures in `content/samples/` and `validate:contracts` / `verify:pipeline` scripts (`QA-003`, `OPS-001`).
- Any Tier B or Tier C packages (YAML frontmatter uses a clean deterministic serializer with zero new dependencies).

## 5. Allowed & Protected Paths

- **Allowed Paths (Create/Modify):**
  - `src/state/lifecycle.ts`, `src/state/cannibalization.ts`, `src/state/index.ts`
  - `src/quality/**`
  - `src/adapters/**`
  - `tests/lifecycle.test.ts`, `tests/cannibalization.test.ts`, `tests/quality.gate.test.ts`, `tests/webtrah.adapter.test.ts`, `tests/reelcraft.adapter.test.ts`
  - `docs/10-planning/tasks/BUNDLE-002.md`, `docs/10-planning/BACKLOG.md`, `PROJECT_STATE.md`, `SESSION_HANDOFF.md`
- **Protected Paths (Do Not Modify Without New Human Approval):**
  - `AGENTS.md`, `README.md`, `docs/00-product/**`, `docs/01-requirements/**`, `docs/02-domain/**`, `docs/03-architecture/**`, `docs/04-content-contracts/**`, `docs/05-ai-adapters/**`, `docs/06-quality/**`, `docs/07-operations/**`, `docs/08-decisions/**`, `docs/09-ai/**`, `.agents/**`, `package.json`

## 6. Dependencies, Assumptions & Trade-offs

- **Dependencies:** Zero new npm dependencies added. Uses Node 24 built-ins (`node:crypto`, `node:fs`, `node:path`, `node:sqlite`, global `fetch`) and pinned `zod@4.6.7`.
- **Deterministic YAML Frontmatter:** Implemented via a small, strictly escaped YAML serializer in `bundle-builder.ts` (handles quotes, colons, arrays, and multiline safety cleanly without introducing an external YAML library).
- **Risk & Mitigation (Stale Approval Bypass):** If an operator or agent edits `brief.json` or projections after `cf approve`, exporting stale content would violate `ADR-0005`. Mitigated by binding both `qa_runs` and `approvals` to `content_hash` and verifying `assertApprovedForExport(db, briefId, currentHash)` immediately before every non-dry-run export or Draft-Only push.
- **Risk & Mitigation (Accidental Overwrite in Sibling Reelcraft Repo):** Cross-repo handoff into `REELCRAFT_ROOT` could clobber recorded human voiceovers (`assets/vo.mp3`). Mitigated by refusing to overwrite an existing episode directory unless `force: true` is explicitly passed, and never deleting existing files inside `assets/`.

## 7. Acceptance Criteria

- [x] `src/state/lifecycle.ts` enforces valid state transitions, binds QA/approval records to deterministic SHA-256 `content_hash`, invalidates approval on content edits, and blocks unapproved non-dry-run exports.
- [x] `src/state/cannibalization.ts` blocks exact slug and exact normalized keyword collisions and flags Jaccard token overlap `>= 0.60` as a warning.
- [x] `src/quality/` implements `QA-BLK-001` through `QA-BLK-010`, Indonesian/English anti-AI-slop detection, Webtrah SEO & internal-link verification, Reelcraft compliance/provenance checks, and deterministic `0..100` scoring (`passed = blockers.length === 0 && score >= 80`).
- [x] `src/adapters/webtrah/` builds `article.md` (clean YAML frontmatter `status: draft`), `article.json`, valid Schema.org `seo-schema.json`, `internal-links.json`, and `export-manifest.json`; `draft-push.client.ts` enforces `status: "draft"`, sends `Idempotency-Key`, supports `dryRun`, and redacts bearer tokens in previews/errors.
- [x] `src/adapters/reelcraft/` builds Reelcraft v1.0 valid `episode.json`, paced `voiceover-script.md`, zero-em-dash `social-captions.md` (with `#afiliasi` when required), and `handoff-manifest.json` (`shopeeAiToggleRequired`), plus safe path-guarded workspace handoff with overwrite protection.
- [x] `src/adapters/cascade.ts` coordinates 1-to-Many exports (Webtrah + 1..N Reelcraft episodes) with approval-gate enforcement and SQLite `exports` audit logging.
- [x] All 5 new Vitest suites (`lifecycle`, `cannibalization`, `quality.gate`, `webtrah.adapter`, `reelcraft.adapter`) plus Phase 1 suites pass cleanly.
- [x] One fresh, uninterrupted run of `npm run verify` and `git diff --check` exits `0` with zero em dashes and zero leaks.
- [x] State reconciliation completed (`BUNDLE-002.md` `DONE`, `BACKLOG.md`, `PROJECT_STATE.md`, `SESSION_HANDOFF.md`) and clean SSH-signed local commits created without pushing.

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

All Phase 2 additions live in new modules under `src/state/`, `src/quality/`, `src/adapters/`, and `tests/` without breaking existing Phase 1 contracts or `001_initial` SQLite tables. Rollback is cleanly achieved via `git revert` of the `BUNDLE-002` commits.

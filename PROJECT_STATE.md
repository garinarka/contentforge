# Contentforge Project State

**Document Type:** Operational Snapshot
**Authority:** Non-authoritative
**Snapshot Phase:** Phase 3 - MVP `v0.1.0` COMPLETE (`BUNDLE-003` VERIFIED DONE - Ready for Daily Producer Mode)
**Repository Branch:** main
**Remote Origin:** `https://github.com/garinarka/contentforge.git` (Private)
**Canonical Working Tree:** `/home/garin/projects/contentforge`

> This document is an operational checkpoint only.
> It MUST NOT override authoritative project documentation, accepted ADRs,
> approved requirements, editorial/SEO rules, compliance rules, or AI governance.

---

## Current Status

Contentforge has completed its entire **MVP (`v0.1.0`) delivery lifecycle** across **Phase 0 (`DOC-001`..`DOC-006`)**, **Phase 1 (`BUNDLE-001`)**, **Phase 2 (`BUNDLE-002`)**, and **Phase 3 (`BUNDLE-003`)**. The local-first Hub-and-Spoke COPE content automation engine is fully operational: `node:sqlite` WAL store & migrations, canonical Zod v4 contracts (`zod@4.6.7`, cross-verified against Reelcraft's real `EpisodeSchema` v1.0), content-hash-bound Human Approval Gate, duplicate/Jaccard cannibalization checker, deterministic 10-blocker Quality Gate (`QA-BLK-001`..`010` + anti-slop/SEO scoring), Webtrah Blog bundle & Draft-Only HTTP Push client, Reelcraft v1.0 episode adapter & safe workspace handoff, Hybrid AI layer (Agent-Driven Rp 0 context packets + 4 native-`fetch` BYOK adapters), unified `cf` CLI with `--json`, 2 Indonesian reference samples, full 6-stage `npm run verify`, and Producer Mode (`.agents/workflows/produce-content.md`).

## Founding Decisions Locked (Human-Confirmed)

1. **Project Identity:** `contentforge` at `/home/garin/projects/contentforge` (independent companion repository supporting `/home/garin/projects/webtrah` and `/home/garin/projects/reelcraft`).
2. **Runtime & Architecture (MVP v0.1):** Local-First CLI + SQLite State + Agent Workflows (Node.js/TypeScript strict + Zod v4, Rp 0 server cost, directly compatible with Reelcraft contracts; optional local web review UI deferred to Phase 4 / V1).
3. **AI & LLM Automation Strategy:** Hybrid execution combining Agent-Driven zero-API-cost workflows alongside pluggable BYOK LLM adapters (`gemini`, `openai`, `anthropic`, `openrouter`), gated by a mandatory Human Approval Gate.
4. **Cross-Project Handoff Mechanism (MVP):** Export Package + Safe Draft Push:
   - **Webtrah Blog:** Structured Markdown + YAML Frontmatter + JSON-LD + internal-link manifest JSON bundle, plus optional authenticated Draft-Only HTTP Push to Laravel (`status: "draft"` strictly enforced).
   - **Reelcraft Video:** Export validated `episode.json` v1.0 + voiceover script + social captions package, with optional safe filesystem export into `<REELCRAFT_ROOT>/content/episodes/<episode-id>/` and schema parity validation.

## Accepted Architecture Decisions (Phase 0 Baseline)

1. `ADR-0001`: Local-First TypeScript CLI and SQLite WAL State Store.
2. `ADR-0002`: Hub-and-Spoke COPE Canonical ContentBrief Architecture (Webtrah + Reelcraft Cascade).
3. `ADR-0003`: Zod v4 Strict Contracts and Reelcraft `EpisodeSchema` v1.0 Parity.
4. `ADR-0004`: Hybrid Agent-First Workflow and Pluggable BYOK LLM Adapters.
5. `ADR-0005`: Mandatory Human Approval Gate and Draft-Only External Push Boundary.
6. `ADR-0006`: Deterministic Editorial Quality, SEO, Cannibalization, and Anti-Slop Linter.

## Completed Execution Lifecycles

- **Phase 0 (`DOC-001` through `DOC-006`):** Full specification and governance baseline authored, audited, signed, and pushed to `origin/main`.
- **Phase 1 (`BUNDLE-001`: `FOUND-001`, `FOUND-002`, `STATE-001`, `CONTRACT-001`..`CONTRACT-003`):** Node 24/TS strict/`zod@4.6.7`/ESLint/Vitest foundation, path-containment & secret-redaction guards, `node:sqlite` WAL migrations + repositories, canonical Hub/Webtrah/Reelcraft v1.0 parity contracts, `verify:hygiene`, and 5 Vitest suites (20 tests) verified done.
- **Phase 2 (`BUNDLE-002`: `STATE-002`, `STATE-003`, `QA-001`, `QA-002`, `ADAPTER-001`..`ADAPTER-003`):** Content-hash-bound lifecycle & human approval gate, duplicate/Jaccard cannibalization checker, deterministic Quality Gate (`QA-BLK-001`..`010`, anti-slop, SEO, internal links, Reelcraft compliance), Webtrah Blog bundle & Draft-Only HTTP push, Reelcraft episode bundle & safe workspace handoff, 1-to-Many cascade coordinator, and 5 new Vitest suites (33 total tests) verified done.
- **Phase 3 (`BUNDLE-003`: `AI-001`..`003`, `CLI-001`..`002`, `QA-003`, `OPS-001`, `v0.1.0`):** Hybrid AI context packets, `local-notes` research provider, 4 pluggable BYOK LLM adapters (`gemini`, `openai`, `anthropic`, `openrouter`), unified `cf` CLI (`init`, `cluster:*`, `brief:*`, `packet`, `project`, `qa`, `approve`, `reject`, `export`, `mark-published`, `status`, `calendar`), 2 Indonesian reference samples (cross-verified against Reelcraft's real `EpisodeSchema`), `validate:contracts`, `verify:pipeline`, and full 6-stage `npm run verify` (12 Vitest suites / 36 tests) verified done.

## Current Execution Boundary

- **Active READY Tasks:** None (all MVP `P0`/`P1` backlog items are `COMPLETE`).
- **Operational Mode:** Ready for daily Producer Mode (`/produce-content`) operations for Webtrah Blog and Reelcraft Video; Phase 4 (`V1-001`..`V1-005`) remains deferred until real weekly usage justifies V1 expansion.

## Recent Lifecycle Checkpoints

### Checkpoint 000 - Phase 0 Specification & Governance Baseline (2026-12-07)
- **Scope:** Researched and reverse-engineered 6 open-source content automation projects (`clawnify/OpenSEO`, `GalMoussan/Content-factory`, `AI-Answer/ContentRepurposeSystem`, `enveryurtsever/envoraicms`, `Vedant005/Vikara`, `gitroomhq/postiz-app`); locked 4 human Founding Decisions; created complete Phase 0 governance, product specs, requirements, traceability matrix, domain/editorial/compliance rules, pipeline architecture, canonical brief/Webtrah/Reelcraft contracts, hybrid AI adapter spec, QA baseline, operations workflow, `ADR-0001` through `ADR-0006`, AI constitution, task protocol, MVP, roadmap, backlog, and `.agents/` rules/workflows.
- **Code Touched:** None (pre-code Phase 0 gate).
- **Verification:** Cross-document ID consistency and zero-em-dash audit passed.
- **Next Gate:** Human review of Phase 0 documents and explicit authorization to draft the first `READY` task specification (`BUNDLE-001` / Phase 1 Foundation & Canonical Contracts).

### Checkpoint 001 - Phase 1 Foundation, SQLite WAL State & Canonical Contracts (`BUNDLE-001`, 2026-12-08)
- **Scope:** Bootstrapped Node 24 + TypeScript strict + `zod@4.6.7` + ESLint + Vitest workspace (`FOUND-001`, `FOUND-002`); implemented `src/security/path-guard.ts` (symlink/traversal guard), `src/security/redaction.ts`, and `scripts/verify-hygiene.ts`; implemented `node:sqlite` WAL store, `001_initial` migrations, `ClusterRepository`, and `ContentRepository` (`STATE-001`); implemented `ContentBriefSchema`, `QualityReportSchema`, `WebtrahArticleSchema` (`status: "draft"` lock), and exact Reelcraft `EpisodeSchema` v1.0 parity (`CONTRACT-001`..`CONTRACT-003`); added 5 Vitest test suites (20 tests).
- **Verification:** `npm run verify` passed all 4 Phase 1 stages (`tsc --noEmit`, `eslint .`, 5 Vitest files / 20 tests passing in < 1s, `verify:hygiene` 63 files scanned with 0 em dashes and 0 leaks) and `git diff --check` clean.
- **Next Gate:** Human push to `origin/main` and authorization to draft `BUNDLE-002` (Phase 2: State Machine, Cannibalization, Quality Gate & Webtrah/Reelcraft Adapters).

### Checkpoint 002 - Phase 2 State Machine, Quality Gate & Channel Adapters (`BUNDLE-002`, 2026-12-09)
- **Scope:** Implemented `src/state/lifecycle.ts` (SHA-256 canonical hashing, allowed transitions, `recordQaRun`, `approveBrief`, `rejectBrief`, `syncContentHash` stale-approval invalidation, fail-closed `assertApprovedForExport`, `recordExport`, `markPublished`) and `src/state/cannibalization.ts` (`STATE-002`, `STATE-003`); implemented deterministic `src/quality/` (`antislop.ts`, `seo-linter.ts`, `compliance-gate.ts`, `runner.ts` covering `QA-BLK-001`..`010` + scored deductions, `QA-001`, `QA-002`); implemented `src/adapters/webtrah/` (`jsonld-builder.ts`, `bundle-builder.ts`, `draft-push.client.ts`), `src/adapters/reelcraft/` (`script-builder.ts`, `captions-builder.ts`, `manifest-builder.ts`, `workspace-handoff.ts`), and 1-to-Many `src/adapters/cascade.ts` (`ADAPTER-001`..`003`); added 5 new Vitest suites (`lifecycle`, `cannibalization`, `quality.gate`, `webtrah.adapter`, `reelcraft.adapter`).
- **Verification:** `npm run verify` passed all 4 stages (`tsc --noEmit`, `eslint .`, 10 Vitest files / 33 tests passing in < 1s, `verify:hygiene` 87 files scanned with 0 em dashes and 0 leaks) and `git diff --check` clean.
- **Next Gate:** Human push to `origin/main` and authorization to draft `BUNDLE-003` (Phase 3 MVP `v0.1.0`: Hybrid AI, Unified `cf` CLI, Reference Samples & 6-stage `npm run verify`).

### Checkpoint 003 - Phase 3 MVP `v0.1.0` Release (`BUNDLE-003`, 2026-12-09)
- **Scope:** Implemented `src/ai/` (`context-packet.ts`, `local-notes.provider.ts`, `gemini`/`openai`/`anthropic`/`openrouter` native-`fetch` BYOK adapters, `registry.ts` with 1-retry Zod repair, `AI-001`..`003`); implemented unified `cf` CLI (`src/cli/env.ts`, `args.ts`, `workspace.ts`, `runner.ts`, `index.ts`, `CLI-001`, `CLI-002`); created 2 verified Indonesian reference samples (`content/samples/2026-12-kekerabatan-nusantara-cascade/` and `content/samples/2026-12-tws-200k-affiliate-pack/`, `OPS-001`); added `scripts/validate-contracts.ts`, `scripts/verify-pipeline.ts`, bumped `package.json` to `0.1.0` with full 6-stage `npm run verify` (`QA-003`); added `tests/ai.adapters.test.ts` and `tests/cli.e2e.test.ts`.
- **Verification:** Full 6-stage `npm run verify` passed uninterrupted (`tsc --noEmit`, `eslint .`, `validate:contracts` 2/2 samples passing, 12 Vitest files / 36 tests passing, `verify:pipeline` 10 output artifacts + fail-closed approval gate verified, `verify:hygiene` 112 files scanned with 0 em dashes and 0 leaks), both sample `episode.json` files cross-verified cleanly against Reelcraft's production `EpisodeSchema`, and `git diff --check` clean.
- **Next Gate:** Human push to `origin/main`; Contentforge `v0.1.0` is production-ready for daily Producer Mode (`/produce-content`) operations.

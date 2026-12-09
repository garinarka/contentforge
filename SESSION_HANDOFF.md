# Contentforge Session Handoff

**Document Type:** AI Session Recovery Guide
**Authority:** Non-authoritative
**Current Phase:** Phase 2 - State Machine, Cannibalization Guard, Quality Gate & Channel Adapters (`BUNDLE-002` VERIFIED DONE, Ready for Phase 3 MVP `BUNDLE-003`)

> This file exists so any new human or AI session can recover exact project state
> from the repository instead of relying on chat history.
> Repository authority always takes precedence over this handoff document.

---

## Start Here

A new AI session must begin by reading:

1. `AGENTS.md`
2. `PROJECT_STATE.md`
3. `docs/00-product/PRODUCT_CONSTITUTION.md`
4. `docs/00-product/PRD.md`, `docs/00-product/SCOPE.md`, and `docs/00-product/BENCHMARK_REVERSE_ENGINEERING.md`
5. `docs/01-requirements/REQUIREMENT_BASELINE.md` and `docs/01-requirements/TRACEABILITY_MATRIX.md`
6. `docs/02-domain/DOMAIN_MODEL.md`, `docs/02-domain/EDITORIAL_AND_SEO_RULES.md`, and `docs/02-domain/COMPLIANCE_AND_FACT_INTEGRITY.md`
7. `docs/04-content-contracts/` (`CONTENT_BRIEF_CONTRACT.md`, `WEBTRAH_BLOG_CONTRACT.md`, `REELCRAFT_BRIDGE_CONTRACT.md`)
8. `docs/09-ai/AI_CONSTITUTION.md` and `docs/09-ai/TASK_PROTOCOL.md`
9. Applicable accepted ADRs in `docs/08-decisions/`
10. `docs/10-planning/BACKLOG.md` and any active `READY` task specification in `docs/10-planning/tasks/`

Do not reconstruct requirements from memory or chat transcripts when repository documentation exists.

## Current Project Position

- Phase 0 (`DOC-001`..`DOC-006`), Phase 1 (`BUNDLE-001`), and Phase 2 (`BUNDLE-002`: `STATE-002..003`, `QA-001..002`, `ADAPTER-001..003`) are COMPLETE.
- Local `npm run verify` passes cleanly (`tsc --noEmit`, `eslint .`, 10 Vitest suites / 33 tests, `verify:hygiene` 87 files scanned with 0 em dashes and 0 leaks).
- All 4 Founding Decisions remain locked in `PROJECT_STATE.md`.

## Immediate Next Steps

1. User pushes `BUNDLE-002` signed commits to `origin/main`.
2. When the user says "Lanjutkan" or authorizes Phase 3, follow `.agents/workflows/full-chat-workflow.md` to draft `docs/10-planning/tasks/BUNDLE-003.md` (covering `AI-001`, `AI-002`, `AI-003`, `CLI-001`, `CLI-002`, `QA-003`, `OPS-001` for MVP `v0.1.0` completion) and STOP for explicit `READY` approval before writing code.
3. Once `BUNDLE-003` (`v0.1.0`) is verified done, daily content production for Webtrah Blog and Reelcraft Video routes to `.agents/workflows/produce-content.md`.

## Recent Lifecycle Checkpoints

### Checkpoint 000 - Phase 0 Baseline Established (2026-12-07)
- **Outcome:** Complete Phase 0 specification suite created in `/home/garin/projects/contentforge`.
- **Blocked / Waiting On:** Human review of Phase 0 documents and authorization to draft Phase 1 `BUNDLE-001`.

### Checkpoint 001 - BUNDLE-001 Verified Done (2026-12-08)
- **Outcome:** Phase 1 Foundation, `node:sqlite` WAL State & Canonical Zod v4 Contracts (`FOUND-001`, `FOUND-002`, `STATE-001`, `CONTRACT-001`..`CONTRACT-003`) implemented and verified via `npm run verify` (20/20 Vitest tests passing, 0 lint/type/hygiene errors).
- **Blocked / Waiting On:** Human push to `origin/main` and authorization to draft `BUNDLE-002` (Phase 2: State Machine, Quality Gate & Webtrah/Reelcraft Adapters).

### Checkpoint 002 - BUNDLE-002 Verified Done (2026-12-09)
- **Outcome:** Phase 2 Lifecycle State Machine, Cannibalization Guard, Deterministic Quality Gate (`QA-BLK-001`..`010`), Webtrah Blog Adapter + Draft-Only Push, Reelcraft Adapter + Workspace Handoff, and 1-to-Many Cascade Coordinator (`STATE-002..003`, `QA-001..002`, `ADAPTER-001..003`) implemented and verified via `npm run verify` (33/33 Vitest tests passing, 0 lint/type/hygiene errors).
- **Blocked / Waiting On:** Human push to `origin/main` and authorization to draft `BUNDLE-003` (Phase 3 MVP `v0.1.0`: Hybrid AI, Unified `cf` CLI, Reference Samples & 6-stage `npm run verify`).

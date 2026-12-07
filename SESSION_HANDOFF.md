# Contentforge Session Handoff

**Document Type:** AI Session Recovery Guide
**Authority:** Non-authoritative
**Current Phase:** Phase 0 - Specification & Governance Baseline COMPLETE (Awaiting Human Review & Phase 1 `BUNDLE-001` Authorization)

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

- Phase 0 (`DOC-001` through `DOC-006`) is COMPLETE, committed with verified SSH signatures on `main`, and published to private remote `https://github.com/garinarka/contentforge.git`.
- No application source code or `package.json` has been written yet (Phase 0 pre-code gate respected).
- All 4 Founding Decisions are locked in `PROJECT_STATE.md`: `contentforge` identity, Local-First TypeScript CLI + SQLite WAL + Agent Workflows, Hybrid Agent-First + BYOK LLM adapters with mandatory Human Approval Gate, and Export Package + Safe Draft Push for Webtrah Blog and Reelcraft Video.

## Immediate Next Steps

1. User reviews Phase 0 documentation in `/home/garin/projects/contentforge`.
2. When the user says "Lanjutkan" or authorizes Phase 1, follow `.agents/workflows/full-chat-workflow.md` to draft `docs/10-planning/tasks/BUNDLE-001.md` (covering `FOUND-001`, `FOUND-002`, `STATE-001`, `CONTRACT-001`, `CONTRACT-002`, `CONTRACT-003`) and STOP for explicit `READY` approval before writing code.
3. After MVP (`BUNDLE-001`..`BUNDLE-003`) is verified done, daily content production for Webtrah Blog and Reelcraft Video routes to `.agents/workflows/produce-content.md`.

## Recent Lifecycle Checkpoints

### Checkpoint 000 - Phase 0 Baseline Established (2026-12-07)
- **Outcome:** Complete Phase 0 specification suite created in `/home/garin/projects/contentforge`.
- **Blocked / Waiting On:** Human review of Phase 0 documents and authorization to draft Phase 1 `BUNDLE-001`.

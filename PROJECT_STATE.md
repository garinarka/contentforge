# Contentforge Project State

**Document Type:** Operational Snapshot
**Authority:** Non-authoritative
**Snapshot Phase:** Phase 0 - Specification & Governance Baseline (`DOC-001`..`DOC-006` COMPLETE)
**Repository Branch:** main
**Remote Origin:** `https://github.com/garinarka/contentforge.git` (Private)
**Canonical Working Tree:** `/home/garin/projects/contentforge`

> This document is an operational checkpoint only.
> It MUST NOT override authoritative project documentation, accepted ADRs,
> approved requirements, editorial/SEO rules, compliance rules, or AI governance.

---

## Current Status

Contentforge has completed **Phase 0 (`DOC-001` through `DOC-006`)**: the complete specification-driven governance, product constitution, benchmark reverse-engineering analysis, requirements baseline, domain/editorial/compliance rules, Hub-and-Spoke COPE pipeline architecture, canonical Zod contract specifications (aligned with Webtrah Blog and Reelcraft `EpisodeSchema` v1.0), hybrid AI adapter spec, quality gate baseline, local operations workflow, 6 foundational ADRs, AI constitution, task protocol, MVP/roadmap/backlog, and `.agents/` rules and workflows.

No source code has been written yet, strictly preserving the pre-code Phase 0 gate.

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

- **Phase 0 (`DOC-001` through `DOC-006`):** Full specification and governance baseline authored and audited.

## Current Execution Boundary

- **Active READY Tasks:** None (awaiting human review of Phase 0 baseline and explicit authorization to draft `BUNDLE-001` for Phase 1 Foundation & Canonical Contracts).
- **Next Unblocked Workstream:** Phase 1 (`FOUND-001`, `FOUND-002`, `STATE-001`, `CONTRACT-001`, `CONTRACT-002`, `CONTRACT-003`).

## Recent Lifecycle Checkpoints

### Checkpoint 000 - Phase 0 Specification & Governance Baseline (2026-12-07)
- **Scope:** Researched and reverse-engineered 6 open-source content automation projects (`clawnify/OpenSEO`, `GalMoussan/Content-factory`, `AI-Answer/ContentRepurposeSystem`, `enveryurtsever/envoraicms`, `Vedant005/Vikara`, `gitroomhq/postiz-app`); locked 4 human Founding Decisions; created complete Phase 0 governance, product specs, requirements, traceability matrix, domain/editorial/compliance rules, pipeline architecture, canonical brief/Webtrah/Reelcraft contracts, hybrid AI adapter spec, QA baseline, operations workflow, `ADR-0001` through `ADR-0006`, AI constitution, task protocol, MVP, roadmap, backlog, and `.agents/` rules/workflows.
- **Code Touched:** None (pre-code Phase 0 gate).
- **Verification:** Cross-document ID consistency and zero-em-dash audit passed.
- **Next Gate:** Human review of Phase 0 documents and explicit authorization to draft the first `READY` task specification (`BUNDLE-001` / Phase 1 Foundation & Canonical Contracts).

# Contentforge Engineering Governance

**Status:** APPROVED (Phase 0 Baseline)
**Authority:** Repository Entry Point

## 1. Purpose

This file is the mandatory entry point for every human or AI engineering and content-operations session in Contentforge.

Contentforge is developed using specification-driven engineering. Code is not the primary source of product truth. Product constitution, requirements, editorial and SEO rules, fact-integrity and compliance rules, canonical content contracts, accepted architectural decisions, and approved task specifications govern all engineering and content production work.

The objective is to build a durable, local-first, contract-driven content operations and automation engine that powers both **Webtrah** (Nusantara genealogy and heritage blog articles) and **Reelcraft** (multi-niche programmatic 9:16 short-form animated videos for affiliate marketing and education) from one canonical source of truth, while preventing AI slop, keyword cannibalization, fabricated facts, platform compliance penalties, and architectural drift.

## 2. Mandatory Reading Order

Before modifying the repository or executing content production pipelines, read applicable documentation in this order:

1. `AGENTS.md`
2. `docs/00-product/PRODUCT_CONSTITUTION.md`
3. `docs/00-product/PRD.md`, `docs/00-product/SCOPE.md`, and `docs/00-product/BENCHMARK_REVERSE_ENGINEERING.md`
4. `docs/01-requirements/REQUIREMENT_BASELINE.md` and `docs/01-requirements/TRACEABILITY_MATRIX.md`
5. `docs/02-domain/DOMAIN_MODEL.md`, `docs/02-domain/EDITORIAL_AND_SEO_RULES.md`, and `docs/02-domain/COMPLIANCE_AND_FACT_INTEGRITY.md`
6. Accepted ADRs in `docs/08-decisions/`
7. Applicable architecture, content contract, AI adapter, quality, and operations specifications (`docs/03-architecture/` through `docs/07-operations/`)
8. `docs/09-ai/AI_CONSTITUTION.md` and `docs/09-ai/TASK_PROTOCOL.md`
9. The current `READY` task specification in `docs/10-planning/tasks/`

Never implement from a task title or chat summary alone.

## 3. Authority Hierarchy

When documents conflict, resolve strictly using this hierarchy:

### Level 0
Explicit human-approved change.

### Level 1
Product Constitution (`docs/00-product/PRODUCT_CONSTITUTION.md`).

### Level 2
PRD, Scope, and Requirement Baseline (`docs/00-product/PRD.md`, `docs/00-product/SCOPE.md`, `docs/01-requirements/REQUIREMENT_BASELINE.md`).

### Level 3
Domain Model, Editorial & SEO Rules, and Compliance & Fact Integrity Rules (`docs/02-domain/`).

### Level 4
Accepted Architecture Decision Records (`docs/08-decisions/ADR-*.md`).

### Level 5
Pipeline Architecture, Content Contracts, AI Adapter Spec, Quality Baseline, and Operations (`docs/03-architecture/` through `docs/07-operations/`).

### Level 6
Task Specification (`docs/10-planning/tasks/`).

### Level 7
Source code, SQLite migrations, exported content packages, and automated tests.

Higher authority always wins. An ADR may never override Product Constitution or Compliance & Fact Integrity Rules. If two documents at the same authority level contradict each other, STOP and request human resolution.

## 4. Core Engineering & Content-Ops Rules

- **Hub-and-Spoke Separation (COPE):** Topic intake, verified facts, and editorial strategy belong strictly in the canonical `ContentBrief`. Channel formatting belongs strictly in modular projection adapters (`webtrah-blog` and `reelcraft-episode`). Core orchestration must never hardcode one blog layout or one video brand pack.
- **Fact Integrity Over Output Volume:** Never fabricate historical Nusantara genealogy facts, dates, kinship claims, product specifications, prices, or clinical/financial outcomes. Every factual claim must carry a source reference or remain explicitly marked `verified: false` until human sign-off.
- **Mandatory Human Approval Gate:** Automated drafting and quality linting may advance content up to `QA_PASSED` (review queue). Only explicit human approval transitions an item to `APPROVED` and authorizes export or Draft-Only HTTP push.
- **Draft-Only External Push (Never Live Auto-Publish):** Pushing to Webtrah's future Laravel Blog API must strictly target `status: "draft"` endpoints. Contentforge must never auto-publish live blog articles or auto-post to TikTok, Instagram, YouTube, or Shopee.
- **Strict Downstream Contract Parity:** Every Reelcraft export must validate cleanly against Reelcraft's canonical `EpisodeSchema` v1.0 invariants (hook `<= 65` chars, caption cue `<= 42` chars, compatible archetype/scene kinds, duration `10s..90s`, honest `provenance` flags, zero em dashes). Every Webtrah export must conform to `WebtrahArticleSchema` v1.0 (Markdown + frontmatter + JSON-LD + internal link manifest).
- **Anti-Slop & Zero Em Dashes (`\u2014`):** Em dashes (`\u2014`) and generic AI filler phrases are forbidden across all Indonesian and English blog drafts, video scripts, social captions, documentation, and commit messages.
- **Duplicate & Keyword Cannibalization Guard:** Before briefing or drafting a new topic, query the local SQLite ledger to prevent duplicate slugs, overlapping primary keywords on Webtrah, or repetitive product angles on Reelcraft.
- **Clean Code Comments:** Never narrate obvious code. Keep comments strictly focused on state-machine invariants, schema parity rationale, SEO/compliance rules, or path-safety guards.
- **No Unapproved Architecture Drift:** Do not introduce web dashboards, remote PostgreSQL/Redis infrastructure, distributed queues, browser-automation social posters, or Tier C dependencies without human approval and an accepted ADR.
- **No Secrets in Repository:** LLM API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENROUTER_API_KEY`), SERP keys, and Webtrah Draft API tokens must live strictly in ignored local `.env` files, never in source control, SQLite exports, content briefs, logs, or docs.

## 5. Architecture Baseline

Contentforge uses:

- TypeScript (strict mode) on Node.js
- Local SQLite (WAL mode) as durable state store for topic clusters, content calendar, pipeline checkpoints, fact ledgers, and dedup/cannibalization indices
- Zod v4 (`zod@4.6.7`, aligned with Reelcraft) for canonical `ContentBrief`, `WebtrahArticle`, `ReelcraftEpisode`, and `QualityReport` contracts
- Deterministic 5-stage pipeline (`Intake -> Research -> Draft/Project -> QualityGate -> Approve/Export`)
- Hybrid AI Execution: Agent-Driven zero-API-cost workflow (`.agents/workflows/produce-content.md`) alongside pluggable BYOK LLM adapters (`gemini`, `openai`, `anthropic`, `openrouter`)
- Modular Channel Projection Adapters (`webtrah-blog` and `reelcraft-episode`) with safe local file export and optional authenticated Draft-Only HTTP push
- ESLint + TypeScript typecheck + Vitest + End-to-End Contract & Hygiene Verification (`npm run verify`)

Exact versions and architecture-shaping choices must follow accepted ADRs (`ADR-0001` through `ADR-0006`).

## 6. AI Execution Boundary

AI acts as an **Engineering & Content-Ops Executor**.

AI is not the autonomous:

- Product Owner or Editor-in-Chief
- Historian or Genealogical Fact Authority (for Webtrah)
- Legal, Affiliate, or Platform Compliance Officer (for Reelcraft)
- Software Architect

AI may implement approved engineering tasks, research candidate topics with explicit citations, draft structured briefs/articles/episodes into the review queue, run automated quality linters, and prepare validated export bundles. AI must never auto-approve its own drafts, auto-publish live content, fabricate sources or affiliate claims, or silently expand approved scope.

## 7. Task Execution

Only an explicitly approved task specification with status `READY` in `docs/10-planning/tasks/` may enter engineering implementation.

Required engineering execution sequence:

`READ -> UNDERSTAND -> INSPECT -> PLAN LOCALLY -> IMPLEMENT -> VERIFY -> REPORT -> COMMIT -> STOP`

Governance rules in `.agents/rules/` and `.agents/workflows/full-chat-workflow.md` define pre-flight Git checks, approval gates, verification commands, and state reconciliation. Daily content production without engine code changes routes to `.agents/workflows/produce-content.md`.

## 8. Verification

Before declaring any code task complete, run the full verification contract defined in `docs/06-quality/QUALITY_GATE_AND_QA_BASELINE.md`:

- TypeScript strict typecheck (`npm run typecheck`)
- ESLint checks (`npm run lint`)
- Schema, SQLite migration, and contract parity validation (`npm run validate:contracts`)
- Automated unit and integration tests (`npm run test`)
- End-to-end sample pipeline smoke export (`npm run verify:pipeline`)
- Zero-em-dash and secret-leak hygiene check (`npm run verify:hygiene`)

Never weaken tests, quality linters, Reelcraft parity assertions, or approval-gate guards merely to make verification pass.

## 9. Repository State and Handoff

Operational state is tracked in `PROJECT_STATE.md` and `SESSION_HANDOFF.md`. Both files are non-authoritative snapshots and must never override Level 1 to Level 5 specifications. Update them sequentially after each verified task completion.

<!-- antislop:start -->
## antislop
For copywriting, editorial tone, UI/dashboard surfaces (if added later), or code comments work, apply the installed global antislop suite at `~/.gemini/config/skills/`:
- Core filter: `antislop/SKILL.md`
- Copy & text: `antislop-copywriting/SKILL.md`
- Code comments: `antislop-code/SKILL.md`
<!-- antislop:end -->

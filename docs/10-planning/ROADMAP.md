# Contentforge Roadmap

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## Phase 0: Specification & Governance Baseline (`DOC-001`..`DOC-006`) [COMPLETE]
- Benchmark reverse engineering of 6 open-source content automation projects.
- Full specification-driven governance (`AGENTS.md`, `PRODUCT_CONSTITUTION.md`, `PRD.md`, `SCOPE.md`, `REQUIREMENT_BASELINE.md`, `TRACEABILITY_MATRIX.md`, domain/editorial/compliance rules, pipeline architecture, canonical Hub/Webtrah/Reelcraft contracts, hybrid AI spec, QA baseline, operations workflow, `ADR-0001`..`ADR-0006`, AI governance, planning, and `.agents/` rules/workflows).

## Phase 1: Foundation, SQLite State & Canonical Contracts (`BUNDLE-001`) [PLANNED]
- Git initialization, `.gitignore`, `.env.example`, Node 24 + TypeScript strict + `zod@4.6.7` + ESLint + Vitest workspace.
- `node:sqlite` WAL store + deterministic migrations (`001_initial`) + repositories (`cluster.repo.ts`, `content.repo.ts`).
- Canonical Zod v4 contracts (`brief.schema.ts`, `webtrah.schema.ts`, `reelcraft.schema.ts` v1.0 parity, `quality.schema.ts`) + recursive em-dash guard + secret redaction + path containment helper.

## Phase 2: State Machine, Quality Gate & Channel Adapters (`BUNDLE-002`) [PLANNED]
- Content lifecycle state machine (`IDEA` through `PUBLISHED`) with SHA-256 content-hash-bound approval invalidation.
- Keyword normalization and Jaccard cannibalization checker.
- Deterministic Quality Gate (`QA-BLK-001`..`QA-BLK-010`, anti-AI-slop linter, Webtrah SEO & internal link validator, Reelcraft compliance/provenance gate).
- Webtrah Blog Adapter (Markdown + YAML frontmatter + JSON-LD + internal links + Draft-Only HTTP Push client).
- Reelcraft Episode Adapter (`episode.json`, `voiceover-script.md`, `social-captions.md`, `handoff-manifest.json`, path-guarded workspace copy) + 1-to-Many Cascade coordinator.

## Phase 3: Hybrid AI, Unified CLI, Samples & MVP `v0.1.0` Release (`BUNDLE-003`) [PLANNED]
- Agent-Driven context packet builder + `local-notes` research provider.
- Pluggable BYOK LLM adapters (`gemini`, `openai`, `anthropic`, `openrouter`) using native `fetch()` with structured JSON validation and secret redaction.
- Unified `cf` CLI supporting `--json` agent output across all lifecycle, approval, calendar, and export commands.
- Two committed Indonesian reference sample fixtures (Webtrah+Reelcraft heritage cascade + Reelcraft affiliate comparison), `verify:pipeline`, `verify:hygiene`, full 6-stage `npm run verify`, and verified Producer Mode (`.agents/workflows/produce-content.md`).

## Phase 4: V1 Operational Enhancements (`V1-001`..`V1-005`) [DEFERRED]
Prioritized only after real weekly production usage of MVP `v0.1.0`:
- `V1-001`: Lightweight local Web Review & Editorial Calendar UI (`localhost`) reading the same SQLite WAL store.
- `V1-002`: Optional pluggable SERP / Google Search Console research provider (`ResearchProvider` adapter).
- `V1-003`: Direct post-handoff Reelcraft CLI trigger (`--validate-reelcraft` / `--render-reelcraft`).
- `V1-004`: Webtrah sitemap/API sync-back to refresh published `/blog/<slug>` internal link graph automatically.
- `V1-005`: Local MCP Server exposing Contentforge calendar, cluster, and QA tools to AI agents.

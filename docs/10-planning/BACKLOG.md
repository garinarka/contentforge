# Contentforge Implementation Backlog

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5 - Implementation Planning
**Planning Model:** Controlled rolling-wave backlog
**Execution Authority:** None (requires an explicitly approved `READY` task specification in `docs/10-planning/tasks/`)

---

## 1. Workstream Prefixes

- `DOC`: Phase 0 governance and specification baseline
- `FOUND`: Repository, TypeScript, ESLint, Vitest, security helpers, and `npm run verify` foundation
- `STATE`: SQLite WAL database, migrations, repositories, lifecycle state machine, and cannibalization index
- `CONTRACT`: Canonical Zod v4 schemas (`ContentBrief`, `WebtrahArticle`, `ReelcraftEpisode` v1.0 parity, `QualityReport`)
- `QA`: Deterministic Quality Gate (em-dash guard, anti-slop linter, SEO/link/compliance rules, pipeline smoke test, hygiene)
- `ADAPTER`: Channel projection & export adapters (`webtrah-blog`, `reelcraft-episode`, 1-to-Many cascade)
- `AI`: Hybrid Agent context packet builder, BYOK LLM adapters, and `local-notes` research provider
- `CLI`: Unified `cf` CLI command surface with `--json` output and human approval gate
- `OPS`: Reference sample fixtures and Producer Mode daily workflow validation
- `V1`: Deferred post-MVP enhancements

## 2. Backlog States

- `PLANNED`: Identified in roadmap, not yet elaborated into a task spec
- `ELABORATING`: Currently being detailed into a task spec
- `TASKED`: Included in a `DRAFT` or `READY` task specification
- `COMPLETE`: Verified done and reconciled
- `DEFERRED`: Intentionally postponed to V1 or later

## 3. Priority Classes

- `P0`: Foundational or release-blocking MVP work
- `P1`: Core MVP capability
- `P2`: Early V1 enhancement (post-MVP)

---

## 4. Ordered Backlog Index

| ID | Phase | Priority | Status | Title | Primary Refs |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `DOC-001` | Phase 0 | P0 | `COMPLETE` | Repository hygiene (`.gitignore`, `.gitattributes`, `.editorconfig`), root governance, README, project state, and session handoff | `AGENTS.md`, `README.md` |
| `DOC-002` | Phase 0 | P0 | `COMPLETE` | Product constitution, PRD, scope, and benchmark reverse engineering | `FR-001..022`, `NFR-001..007` |
| `DOC-003` | Phase 0 | P0 | `COMPLETE` | Requirement baseline, traceability matrix, domain, editorial/SEO, and fact rules | `EDIT-001..007`, `FACT-001..006` |
| `DOC-004` | Phase 0 | P0 | `COMPLETE` | Pipeline architecture, canonical Hub/Webtrah/Reelcraft contracts, AI spec, QA, and ops | `ADR-0001..0006` |
| `DOC-005` | Phase 0 | P0 | `COMPLETE` | Architecture Decision Records (`ADR-0001` through `ADR-0006` + template) | `ADR-0001..0006` |
| `DOC-006` | Phase 0 | P0 | `COMPLETE` | AI constitution, task protocol, MVP, roadmap, backlog, and `.agents/` rules/workflows | `TASK_PROTOCOL.md` |
| `FOUND-001` | Phase 1 | P0 | `COMPLETE` | `.env.example` and Node 24/TS strict/`zod@4.6.7` package bootstrap | `FR-001`, `NFR-001`, `NFR-004`, `ADR-0001` |
| `FOUND-002` | Phase 1 | P0 | `COMPLETE` | ESLint, Vitest, path-containment guard, secret redaction helper, and `npm run verify` skeleton | `NFR-002`, `NFR-004`, `NFR-005` |
| `STATE-001` | Phase 1 | P0 | `COMPLETE` | `node:sqlite` WAL store, deterministic migration `001_initial`, and cluster/content repositories | `FR-001`, `FR-003`, `FR-006`, `ADR-0001` |
| `CONTRACT-001` | Phase 1 | P0 | `COMPLETE` | Canonical `ContentBriefSchema` v1.0 + Claim Ledger + `QualityReportSchema` v1.0 | `FR-005`, `FR-006`, `ADR-0002`, `ADR-0003` |
| `CONTRACT-002` | Phase 1 | P0 | `COMPLETE` | Canonical `WebtrahArticleSchema` v1.0 (`status: "draft"` lock, SEO, internal links) | `FR-008`, `EDIT-002`, `FACT-005`, `ADR-0003` |
| `CONTRACT-003` | Phase 1 | P0 | `COMPLETE` | Strict `ReelcraftEpisodeSchema` v1.0 parity contract + parity unit tests | `FR-011`, `EDIT-007`, `FACT-003`, `FACT-004`, `ADR-0003` |
| `STATE-002` | Phase 2 | P0 | `COMPLETE` | Content lifecycle state machine (`IDEA`..`PUBLISHED`), content-hash calculation, and stale-approval invalidation | `FR-002`, `FR-007`, `FR-020`, `ADR-0005` |
| `STATE-003` | Phase 2 | P0 | `COMPLETE` | Keyword normalization, duplicate slug guard, and Jaccard keyword cannibalization checker | `FR-004`, `EDIT-004`, `ADR-0006` |
| `QA-001` | Phase 2 | P0 | `COMPLETE` | Recursive zero-em-dash scanner, Indonesian/English anti-AI-slop phrase linter, and heading/depth analyzer | `FR-014`, `FR-015`, `EDIT-003`, `EDIT-006`, `ADR-0006` |
| `QA-002` | Phase 2 | P0 | `COMPLETE` | Complete deterministic Quality Gate runner (`QA-BLK-001`..`010`, SEO scorer, link verifier, fact/compliance gate) | `FR-004`, `FR-009`, `FR-015`, `FR-016`, `FACT-001..004`, `ADR-0006` |
| `ADAPTER-001` | Phase 2 | P0 | `COMPLETE` | Webtrah Blog Adapter (`article.md` + frontmatter, `article.json`, JSON-LD, internal links, Draft-Only HTTP Push client) | `FR-008`, `FR-009`, `FR-010`, `FACT-005`, `ADR-0002`, `ADR-0005` |
| `ADAPTER-002` | Phase 2 | P0 | `COMPLETE` | Reelcraft Episode Adapter (`episode.json`, `voiceover-script.md`, `social-captions.md`, `handoff-manifest.json`, path-guarded workspace copy) | `FR-011`, `FR-012`, `FR-013`, `FACT-004`, `FACT-006`, `NFR-005` |
| `ADAPTER-003` | Phase 2 | P1 | `COMPLETE` | 1-to-Many COPE Cascade coordinator linking parent `ContentBrief` to Webtrah + 1..N Reelcraft projections | `FR-007`, `ADR-0002` |
| `AI-001` | Phase 3 | P0 | `COMPLETE` | Agent-Driven context packet compiler (`cf packet`) and `local-notes` zero-API research provider | `FR-017`, `FR-019`, `ADR-0004` |
| `AI-002` | Phase 3 | P1 | `COMPLETE` | Pluggable BYOK `LlmProviderAdapter` registry + native-`fetch` adapters (`gemini`, `openai`, `anthropic`, `openrouter`) with 1-retry Zod repair & secret redaction | `FR-018`, `NFR-004`, `NFR-006`, `ADR-0004` |
| `AI-003` | Phase 3 | P1 | `COMPLETE` | `ResearchProvider` interface & ingestion helper into `brief.json` notes/claims (always marking unverified claims `verified: false`) | `FR-019`, `FACT-001`, `ADR-0004` |
| `CLI-001` | Phase 3 | P0 | `COMPLETE` | Unified `cf` CLI core commands (`init`, `cluster:*`, `brief:*`, `packet`, `status`, `calendar`) with `--json` output | `FR-003`, `FR-021`, `ADR-0001` |
| `CLI-002` | Phase 3 | P0 | `COMPLETE` | Pipeline & governance CLI commands (`project`, `qa`, `approve`, `reject`, `export`, `mark-published`) enforcing mandatory human approval gate | `FR-010`, `FR-013`, `FR-020`, `FR-021`, `ADR-0005` |
| `QA-003` | Phase 3 | P0 | `COMPLETE` | `validate:contracts`, `verify:pipeline`, `verify:hygiene`, and complete 6-stage `npm run verify` integration | `NFR-002`, `NFR-003`, `NFR-004`, `NFR-005`, `NFR-007` |
| `OPS-001` | Phase 3 | P1 | `COMPLETE` | Two Indonesian reference sample fixtures (Webtrah+Reelcraft heritage cascade + Reelcraft affiliate comparison) & verified Producer Mode workflow | `FR-017`, `FR-022`, `LOCAL_CONTENT_OPS_WORKFLOW.md` |
| `V1-001` | Phase 4 | P2 | `DEFERRED` | Localhost Web Review & Editorial Calendar UI over SQLite WAL | `SCOPE.md` |
| `V1-002` | Phase 4 | P2 | `DEFERRED` | Optional pluggable SERP / Google Search Console `ResearchProvider` adapter | `SCOPE.md` |
| `V1-003` | Phase 4 | P2 | `DEFERRED` | Post-handoff Reelcraft CLI validate/render runner (`--render-reelcraft`) | `SCOPE.md` |
| `V1-004` | Phase 4 | P2 | `DEFERRED` | Webtrah live sitemap/API sync-back for automatic internal link graph refresh | `SCOPE.md` |
| `V1-005` | Phase 4 | P2 | `DEFERRED` | Local MCP server exposing Contentforge calendar, cluster, and QA queries | `SCOPE.md` |

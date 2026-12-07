# Contentforge Pipeline Architecture

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## 1. Purpose

This document defines the modular TypeScript runtime architecture, 5-stage deterministic COPE pipeline, SQLite WAL storage design, and cross-repository integration boundaries for Contentforge MVP (`v0.1.0`).

---

## 2. High-Level Hub-and-Spoke COPE Architecture

```text
                      ┌──────────────────────────────────────────┐
                      │       1. INTAKE & CLUSTER MEMORY         │
                      │  (Raw Idea / Product Spec / Keyword)     │
                      │  -> SQLite Dedup & Cannibalization Check │
                      └────────────────────┬─────────────────────┘
                                           │
                                           ▼
                      ┌──────────────────────────────────────────┐
                      │     2. RESEARCH & CLAIM GROUNDING        │
                      │  (Manual Notes / Agent Citations /       │
                      │   Optional ResearchProvider Fallback)    │
                      │  -> Canonical ContentBrief (Hub v1.0)    │
                      └────────────────────┬─────────────────────┘
                                           │
                                           ▼
                      ┌──────────────────────────────────────────┐
                      │      3. CHANNEL PROJECTION LAYER         │
                      │  Mode A: Agent-Driven (Zero API Cost)    │
                      │  Mode B: BYOK LLM Adapters (.env)        │
                      └──────────┬────────────────────┬──────────┘
                                 │                    │
                (Webtrah Target) ▼                    ▼ (Reelcraft Target: 1..N)
        ┌────────────────────────────────┐  ┌──────────────────────────────────┐
        │   Webtrah Blog Adapter         │  │   Reelcraft Episode Adapter      │
        │   - article.md + frontmatter   │  │   - episode.json (Zod v1.0)      │
        │   - article.json               │  │   - voiceover-script.md          │
        │   - seo-schema.json (JSON-LD)  │  │   - social-captions.md           │
        │   - internal-links.json        │  │   - handoff-manifest.json        │
        └────────────────┬───────────────┘  └────────────────┬─────────────────┘
                         │                                   │
                         └─────────────────┬─────────────────┘
                                           ▼
                      ┌──────────────────────────────────────────┐
                      │     4. DETERMINISTIC QUALITY GATE        │
                      │  - Zod v4 Schema & Reelcraft Parity      │
                      │  - Zero Em Dash & Anti-Slop Linter       │
                      │  - Fact Ledger & Affiliate Honesty Check │
                      │  - SEO & Internal Link Verification      │
                      └────────────────────┬─────────────────────┘
                                           │ (QA_PASSED)
                                           ▼
                      ┌──────────────────────────────────────────┐
                      │     5. HUMAN APPROVAL & SAFE HANDOFF     │
                      │  - Explicit `cf approve` Audit Record    │
                      │  - Export Bundles (`out/webtrah/`,       │
                      │    `out/reelcraft/`)                     │
                      │  - Optional Webtrah Draft-Only HTTP Push │
                      │  - Optional Reelcraft Workspace Copy     │
                      └──────────────────────────────────────────┘
```

---

## 3. Planned Repository Directory Structure (Post-Phase 1)

```text
contentforge/
├── AGENTS.md
├── README.md
├── PROJECT_STATE.md
├── SESSION_HANDOFF.md
├── package.json
├── tsconfig.json
├── eslint.config.mjs
├── vitest.config.ts
├── .env.example
├── .agents/
│   ├── rules/
│   └── workflows/
├── docs/
│   └── 00-product/ .. 10-planning/
├── workspace/                        # Local gitignored or user-managed working data
│   ├── contentforge.sqlite           # Local SQLite WAL state store (gitignored)
│   └── briefs/                       # Active local brief folders (gitignored except samples)
├── content/
│   └── samples/                      # Committed reference cascade & affiliate fixtures
│       ├── 2026-12-kekerabatan-nusantara-cascade/
│       └── 2026-12-tws-200k-affiliate-pack/
├── out/                              # Generated export bundles (gitignored)
│   ├── webtrah/<slug>/
│   └── reelcraft/<episode-id>/
├── src/
│   ├── contracts/                    # Pure Zod v4 schemas (Brief, Webtrah, Reelcraft, QA)
│   │   ├── brief.schema.ts
│   │   ├── webtrah.schema.ts
│   │   ├── reelcraft.schema.ts
│   │   ├── quality.schema.ts
│   │   └── index.ts
│   ├── state/                        # SQLite WAL store, migrations, repositories, state machine
│   │   ├── db.ts
│   │   ├── migrations.ts
│   │   ├── lifecycle.ts
│   │   ├── cluster.repo.ts
│   │   ├── content.repo.ts
│   │   └── cannibalization.ts
│   ├── quality/                      # Deterministic linters, SEO scorer, anti-slop, compliance
│   │   ├── hygiene.ts
│   │   ├── antislop.ts
│   │   ├── seo-linter.ts
│   │   ├── compliance-gate.ts
│   │   └── runner.ts
│   ├── adapters/                     # Modular downstream projection & export adapters
│   │   ├── webtrah/
│   │   │   ├── bundle-builder.ts
│   │   │   ├── jsonld-builder.ts
│   │   │   ├── internal-links.ts
│   │   │   └── draft-push.client.ts
│   │   └── reelcraft/
│   │       ├── episode-builder.ts
│   │       ├── script-builder.ts
│   │       ├── captions-builder.ts
│   │       ├── manifest-builder.ts
│   │       └── workspace-handoff.ts
│   ├── ai/                           # Hybrid Agent packet builder + pluggable BYOK LLM adapters
│   │   ├── types.ts
│   │   ├── context-packet.ts
│   │   ├── registry.ts
│   │   ├── providers/
│   │   │   ├── gemini.adapter.ts
│   │   │   ├── openai.adapter.ts
│   │   │   ├── anthropic.adapter.ts
│   │   │   └── openrouter.adapter.ts
│   │   └── research/
│   │       ├── types.ts
│   │       └── local-notes.provider.ts
│   ├── security/                     # Path containment & secret redaction helpers
│   │   ├── path-guard.ts
│   │   └── redaction.ts
│   └── cli/                          # Unified `cf` CLI entry & subcommand handlers
│       ├── index.ts
│       └── commands/
├── scripts/                          # Engineering verification scripts
│   ├── validate-contracts.ts
│   ├── verify-pipeline.ts
│   └── verify-hygiene.ts
└── tests/                            # Vitest unit & integration suites
```

---

## 4. SQLite WAL Storage Design (`node:sqlite`)

Contentforge uses Node.js v24's built-in `node:sqlite` (`DatabaseSync`) with `PRAGMA journal_mode = WAL;` and `PRAGMA foreign_keys = ON;`.

### Core Tables (Migration `001_initial`)
1. `schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)`
2. `topic_clusters (id TEXT PRIMARY KEY, product TEXT NOT NULL, name TEXT NOT NULL, pillar_keyword TEXT NOT NULL, normalized_pillar TEXT NOT NULL, description TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`
3. `content_items (id TEXT PRIMARY KEY, cluster_id TEXT NOT NULL REFERENCES topic_clusters(id), intent TEXT NOT NULL, targets_json TEXT NOT NULL, primary_keyword TEXT NOT NULL, normalized_keyword TEXT NOT NULL, status TEXT NOT NULL, content_hash TEXT NOT NULL, scheduled_date TEXT, live_url TEXT, brief_path TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`
4. `cascade_projections (id TEXT PRIMARY KEY, brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE, target TEXT NOT NULL, projection_slug TEXT NOT NULL, angle TEXT, artifact_path TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(target, projection_slug))`
5. `claims (id TEXT NOT NULL, brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE, category TEXT NOT NULL, statement TEXT NOT NULL, source_type TEXT NOT NULL, source_ref TEXT, verified INTEGER NOT NULL DEFAULT 0, verified_by TEXT, verified_at TEXT, PRIMARY KEY (brief_id, id))`
6. `qa_runs (id TEXT PRIMARY KEY, brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE, content_hash TEXT NOT NULL, passed INTEGER NOT NULL, score INTEGER NOT NULL, report_json TEXT NOT NULL, evaluated_at TEXT NOT NULL)`
7. `approvals (id TEXT PRIMARY KEY, brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE, qa_run_id TEXT NOT NULL REFERENCES qa_runs(id), content_hash TEXT NOT NULL, decision TEXT NOT NULL, reviewer TEXT NOT NULL, notes TEXT, decided_at TEXT NOT NULL)`
8. `exports (id TEXT PRIMARY KEY, brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE, approval_id TEXT REFERENCES approvals(id), target TEXT NOT NULL, destination TEXT NOT NULL, idempotency_key TEXT NOT NULL, dry_run INTEGER NOT NULL, outcome TEXT NOT NULL, details_json TEXT, exported_at TEXT NOT NULL)`

---

## 5. Cross-Repository Isolation Boundary

- Contentforge never imports source files directly across filesystem siblings at runtime (no fragile `../../reelcraft/src/...` relative imports).
- Instead, Contentforge owns a strict version-locked parity schema (`src/contracts/reelcraft.schema.ts` locked to Reelcraft `schemaVersion: "1.0"`) verified by contract parity tests, and communicates with sibling repositories solely via explicit, configurable boundaries:
  - **Reelcraft:** Safe file export to `REELCRAFT_ROOT` (env var, default unset unless explicitly configured by operator).
  - **Webtrah:** Local bundle export (`out/webtrah/<slug>/`) and optional authenticated HTTP Draft Push (`WEBTRAH_BLOG_API_URL` + `WEBTRAH_BLOG_API_TOKEN` from `.env`).

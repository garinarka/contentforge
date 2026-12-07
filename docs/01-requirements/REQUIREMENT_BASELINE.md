# Contentforge Requirement Baseline

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 2

---

## 1. Purpose

This document defines the authoritative functional (`FR-*`) and non-functional (`NFR-*`) requirements for Contentforge MVP (`v0.1.0`). Every requirement must trace to governing domain rules, accepted ADRs, architectural specs, and backlog items in `TRACEABILITY_MATRIX.md`.

---

## 2. Functional Requirements

### A. Editorial State, Clusters & Anti-Cannibalization
- **`FR-001` Local SQLite WAL State Store:** The system must persist topic clusters, content items, source/claim ledgers, cascade parent-child links, QA reports, approval logs, and export records inside a local SQLite database with deterministic versioned migrations.
- **`FR-002` Content Lifecycle State Machine:** Every content item must follow explicit allowed transitions (`IDEA -> RESEARCHED -> BRIEFED -> DRAFTED -> QA_PASSED -> APPROVED -> EXPORTED -> PUBLISHED`, plus `REJECTED` / `ARCHIVED`), rejecting invalid state jumps (such as exporting an unapproved item).
- **`FR-003` Topic Cluster & Editorial Calendar Management:** Users and agents must be able to register topic clusters (Webtrah heritage pillars and Reelcraft niche series), assign target publish dates, and query the backlog via human-readable CLI tables or `--json` output.
- **`FR-004` Duplicate & Keyword Cannibalization Guard:** Before briefing or drafting, the system must check existing slugs, normalized primary keywords, and product-angle identifiers in SQLite and flag exact collisions (hard block) or high token overlap (warning).

### B. Canonical Master Brief (Hub)
- **`FR-005` Canonical `ContentBrief` Zod Schema:** The system must validate every Master Brief against `ContentBriefSchema` v1.0 (`zod@4.6.7`), capturing slug, cluster, channel targets (`webtrah-blog`, `reelcraft-episode`), content intent, persona, keywords, outline, and cascade configuration.
- **`FR-006` Structured Source & Claim Ledger:** Every `ContentBrief` must support a typed list of factual claims (`id`, `statement`, `sourceType`, `sourceRef`, `verified`, `verifiedBy`, `verifiedAt`) so historical Nusantara facts and product specs remain auditable across every projected channel.
- **`FR-007` 1-to-Many COPE Cascade Support:** One canonical `ContentBrief` must be able to project into: (a) a Webtrah Blog Article only, (b) one or more Reelcraft Episodes only, or (c) both a Webtrah Blog Article and 1..N linked Reelcraft Episodes sharing verified facts and cross-references.

### C. Webtrah Blog Projection & Draft Handoff
- **`FR-008` Canonical `WebtrahArticle` Schema & Bundle Export:** The Webtrah projection adapter must produce a validated bundle containing `article.md` (clean Indonesian Markdown with YAML frontmatter), `article.json`, `seo-schema.json` (Schema.org `Article` + optional `FAQPage` + `BreadcrumbList`), and `internal-links.json`.
- **`FR-009` Verified Webtrah Internal Link Graph:** Suggested internal links inside Webtrah articles must resolve strictly against a registry of real Webtrah public routes (`/`, `/about`, `/features`, `/panduan`, `/privasi`, `/ketentuan`) and registered Webtrah `/blog/<slug>` items, rejecting invented or dead links.
- **`FR-010` Authenticated Draft-Only HTTP Push (Optional):** The system must provide a `webtrah-draft-push` exporter that sends validated `WebtrahArticle` payloads to `<WEBTRAH_BLOG_API_URL>` with bearer token authentication from `.env`, an `Idempotency-Key` header, mandatory `--dry-run` preview support, and a hardcoded `status: "draft"` invariant that cannot be overridden to `"published"`.

### D. Reelcraft Episode Projection & Workspace Bridge
- **`FR-011` Strict Reelcraft `EpisodeSchema` v1.0 Parity:** The Reelcraft projection adapter must validate every generated `episode.json` against a mirrored Zod v4 schema enforcing all Reelcraft v1.0 invariants (kebab-case IDs, `1080x1920`, valid `brandId`/`archetype`/`visualStyle`, archetype-compatible scene kinds, `hook.durationSec` 1.5s..4.0s, `hook.headline <= 65` chars, scene duration 1.5s..12.0s, total duration 10s..90s, caption cue `<= 42` chars, monotonic caption timings, honest `provenance` rules, and balanced affiliate offers).
- **`FR-012` Complete Reelcraft Production Bundle:** Alongside `episode.json`, the Reelcraft adapter must generate `voiceover-script.md` (paced Indonesian reading script with beat timings), `social-captions.md` (TikTok, IG Reels, YouTube Shorts, Shopee Video post drafts with affiliate disclosure), and `handoff-manifest.json` (including `shopeeAiToggleRequired` and claim verification summary).
- **`FR-013` Safe Reelcraft Workspace Handoff:** The exporter must write outputs to local `out/reelcraft/<episode-id>/` by default and support an explicit `--handoff-reelcraft` flag that safely copies `episode.json` (and creates `assets/`) into `<REELCRAFT_ROOT>/content/episodes/<episode-id>/` with path-traversal protection and overwrite protection unless `--force` is passed.

### E. Deterministic Quality Gate & Anti-Slop Linter
- **`FR-014` Zero-Em-Dash & Copy Hygiene Guard:** Recursive scanning across every brief, Webtrah article, frontmatter field, JSON-LD block, Reelcraft `episode.json`, voiceover script, and social caption must reject any occurrence of the em dash (`\u2014`).
- **`FR-015` Anti-AI-Slop & Editorial Rubric Scorer:** The quality gate must detect banned Indonesian/English AI filler openings and buzzwords, validate Webtrah SEO structure (meta lengths, H2/H3 hierarchy, keyword presence, minimum readable depth), check Reelcraft copy conciseness and honest caveat presence, and persist a structured `QualityReport`.
- **`FR-016` Fact & Compliance Blocking Gate:** Any Webtrah article or affiliate Reelcraft episode containing unverified mandatory claims (`verified: false` or `productClaimsVerified: false`), missing affiliate disclosure when `ctaType !== 'none'`, or hidden TTS provenance must fail the Quality Gate with actionable error diagnostics.

### F. Hybrid AI Execution, Approval Gate & CLI Operations
- **`FR-017` Agent-Driven Zero-API-Cost Mode:** The CLI must generate deterministic, self-contained context packets (brief + cluster memory + channel contract rules + anti-slop rules) and ingest/validate agent-authored JSON/Markdown drafts without requiring any LLM API key.
- **`FR-018` Pluggable BYOK LLM Adapters:** The system must define a clean `LlmProviderAdapter` interface with implementations/adapters for `gemini`, `openai`, `anthropic`, and `openrouter`, reading credentials strictly from `.env`, supporting structured JSON output validation, and failing cleanly when a provider key is unconfigured.
- **`FR-019` Pluggable Research Grounding with Zero-API Fallback:** Research intake must support manual notes, local reference files, and agent-supplied citations natively at Rp 0 cost, with an optional pluggable `ResearchProvider` interface for future SERP APIs.
- **`FR-020` Mandatory Human Approval CLI Gate:** Exporting to downstream targets or pushing drafts to Webtrah must be blocked unless the item has passed QA (`QA_PASSED`) and received an explicit human approval command (`cf approve --id=<id> --reviewer=<name>`), recording an immutable audit entry in SQLite.
- **`FR-021` Unified CLI Command Surface:** The system must expose a clean, documented CLI (`cf`) covering `init`, `cluster:*`, `brief:*`, `draft:*`, `project`, `qa`, `approve`, `reject`, `export`, `status`, and `calendar`, supporting `--json` output for agent orchestration.
- **`FR-022` Daily Producer Mode Workflow:** Provide an executable agent workflow (`.agents/workflows/produce-content.md`) allowing a user to turn a raw Indonesian topic idea ("unek-unek") or product note into QA-checked Webtrah and/or Reelcraft drafts without engineering bundle overhead.

---

## 3. Non-Functional Requirements

- **`NFR-001` Local-First Rp 0 Fixed Cost:** Core CLI, SQLite state, validation, quality linting, Agent-Driven drafting, and local exports must run locally with zero paid cloud infrastructure or mandatory SaaS subscriptions.
- **`NFR-002` Strict TypeScript & Automated Verification Parity:** TypeScript strict mode (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` where compatible), ESLint, contract parity validation, Vitest unit/integration tests, pipeline smoke test, and hygiene checks must all pass under one unified `npm run verify` command.
- **`NFR-003` Deterministic Quality & Schema Evaluation:** Given identical input artifacts and SQLite state, schema validators, anti-slop linters, SEO scorers, and Reelcraft parity checks must produce 100% deterministic pass/fail results.
- **`NFR-004` Zero Secret Leakage:** API keys and Webtrah bearer tokens must only reside in `.env` (gitignored), must be redacted in CLI logs and error traces, and must never appear in SQLite exports, manifests, or repository commits.
- **`NFR-005` Cross-Repo Path Safety:** Every filesystem read/write (especially cross-repo handoff to `<REELCRAFT_ROOT>`) must normalize and verify canonical paths to block `..` path traversal, symlink escapes, and accidental overwrites of unrelated files.
- **`NFR-006` Extensible Adapter Architecture:** Adding a new BYOK LLM provider, a new Webtrah blog category, a new Reelcraft Brand Pack reference, or a future third output channel must not require modifying core pipeline state-machine logic.
- **`NFR-007` Fast Local Execution:** Local CLI validation, cannibalization checks, and quality linting for a single content cascade must complete in under 2 seconds on a standard developer workstation.

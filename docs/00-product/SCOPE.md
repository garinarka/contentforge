# Contentforge Scope Definition

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 2

---

## 1. Purpose

This document establishes hard scope boundaries for Contentforge MVP (`v0.1.0`), deferred V1 enhancements, and permanently excluded non-goals so implementation remains crisp, maintainable, and aligned with Webtrah and Reelcraft governance.

---

## 2. In Scope for MVP (`v0.1.0`)

1. **Local-First Foundation:**
   - Node.js (v24+) + TypeScript (strict mode) CLI workspace (`contentforge`).
   - Built-in local SQLite (`node:sqlite`, WAL mode) schema and deterministic migrations for topic clusters, content items, source/claim ledgers, cascade lineage, QA runs, approvals, and export logs.
2. **Canonical Zod v4 Contracts (`zod@4.6.7`):**
   - `ContentBriefSchema` v1.0 (Hub contract).
   - `WebtrahArticleSchema` v1.0 (Markdown + Frontmatter + JSON-LD + Internal Links + Draft Push payload).
   - `ReelcraftEpisodeSchema` v1.0 parity contract (exact structural & rule alignment with `/home/garin/projects/reelcraft/src/schema/episode.schema.ts`).
   - `QualityReportSchema` v1.0.
3. **Editorial Memory & Anti-Cannibalization:**
   - Topic cluster registry (Webtrah pillars + Reelcraft niche series).
   - Keyword normalization, Jaccard/token overlap cannibalization checker, and slug uniqueness guard.
4. **Channel Projection & Cascade Engine:**
   - Hub-to-Webtrah Blog package builder (`article.md`, `article.json`, `seo-schema.json`, `internal-links.json`).
   - Hub-to-Reelcraft Episode package builder (`episode.json`, `voiceover-script.md`, `social-captions.md`, `handoff-manifest.json`).
   - 1-to-Many COPE cascade linking one `ContentBrief` to 1 Webtrah article and/or 1..N Reelcraft episodes.
5. **Deterministic Quality Gate & Anti-Slop Linter:**
   - Zero-em-dash (`\u2014`) scanner across all fields.
   - Indonesian & English AI-slop phrase detector.
   - Fact/claim verification check (`verified: true` gate).
   - Webtrah SEO metadata, heading hierarchy, and valid internal route check.
   - Reelcraft duration, character budget, archetype-scene compatibility, and provenance disclosure check.
6. **Hybrid AI Execution Layer:**
   - Agent-Driven zero-API-cost workflow (`.agents/workflows/produce-content.md`) with structured prompt/context packet generation.
   - Pluggable BYOK LLM adapter interface (`gemini`, `openai`, `anthropic`, `openrouter`) reading API keys exclusively from `.env`.
   - Zero-API-fallback research/source ingestion (accepting manual notes, local markdown/JSON notes, or agent-collected citations).
7. **Human Approval Gate & Safe Handoff CLI:**
   - Explicit `cf approve` / `cf reject` state transitions with reviewer identity and timestamp recorded in SQLite.
   - Safe filesystem export to `out/webtrah/<slug>/` and `out/reelcraft/<episode-id>/`.
   - Optional safe handoff copy into `<REELCRAFT_ROOT>/content/episodes/<episode-id>/` (path-traversal guarded, overwrite-protected).
   - Optional authenticated **Draft-Only HTTP Push** to `<WEBTRAH_BLOG_API_URL>` (`status: "draft"` hardcoded and validated, with `--dry-run` support).
8. **Reference Samples & Engineering Verification:**
   - End-to-end sample fixtures covering: (a) Webtrah + Reelcraft heritage cascade, and (b) Reelcraft affiliate product comparison.
   - 6-stage `npm run verify` pipeline (`typecheck`, `lint`, `validate:contracts`, `test`, `verify:pipeline`, `verify:hygiene`).

---

## 3. Deferred to V1 (Phase 4+)

The following capabilities are intentionally deferred until MVP (`v0.1.0`) is running in real weekly production:

1. **Lightweight Local Web Review Dashboard (`localhost`):** Local read/review UI for inspecting the editorial calendar, side-by-side Markdown preview, QA report, and one-click local approval (backed by the same SQLite database).
2. **Optional Automated SERP / Trend Connectors:** Pluggable live connectors for Google Search Console, SerpAPI, RSS feeds, or marketplace product spec fetchers (still writing strictly into `IDEA` / `RESEARCHED` states).
3. **Direct Reelcraft Render Trigger & Batch Queue:** CLI flag `--render` to invoke Reelcraft's `validate:episode` and `render` commands sequentially after handoff.
4. **Webtrah Blog Sync-Back (Live Link Graph Refresh):** Pulling published `/blog/<slug>` titles and URLs from Webtrah's public sitemap or API into SQLite to enrich internal linking automatically.
5. **MCP Server Surface:** Exposing Contentforge's SQLite calendar, cluster check, and QA tools over Model Context Protocol for seamless multi-agent querying (inspired by Postiz MCP).
6. **Optional Cover Image Prompt / Local Media Asset Registry:** Tracking Webtrah blog hero image prompts/files and Reelcraft B-roll asset inventories per brief.

---

## 4. Permanently Out of Scope (Non-Goals)

1. **Social Media Auto-Posting Bots:** No unofficial TikTok, Instagram, YouTube, or Shopee upload automation (protects affiliate/creator accounts from platform bans).
2. **Autonomous Live Blog Publishing:** Contentforge will never directly mutate Webtrah's production PostgreSQL tables or bypass Webtrah's `draft` review state.
3. **Standalone Public CMS Hosting:** Contentforge is a production & operations engine, not a public blog frontend (Webtrah owns its own Laravel + Inertia + Vue 3 public blog frontend).
4. **Video Rendering Engine Duplication:** Contentforge never renders MP4 videos itself (Reelcraft owns Remotion rendering, motion physics, and Brand Packs).
5. **Multi-Tenant SaaS Billing / Cloud Control Plane:** No SaaS auth, subscription billing, or distributed cloud worker clusters.

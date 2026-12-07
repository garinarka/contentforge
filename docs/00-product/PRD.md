# Contentforge Product Requirements Document (PRD)

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 2

---

## 1. Problem Statement

Operating both **Webtrah** (an Indonesian family genealogy platform preparing to launch a public SEO & heritage blog) and **Reelcraft** (a multi-niche programmatic 9:16 animated video engine for affiliate marketing and education) creates a recurring content-operations bottleneck:

1. **Fragmented Ideation & Research:** Topic ideas, keyword opportunities, cultural references, and product specifications live scattered across chats, notes, and browser tabs with no durable editorial memory.
2. **Duplicate Effort Across Channels:** One deep research session (for example, explaining Nusantara kinship levels or breaking down a gadget category) is often manually rewritten from scratch for blog text vs. short-form video scripts.
3. **Contract Translation Friction:** Converting raw research into Reelcraft's strict `episode.json` v1.0 contract (character limits, scene beat kinds, duration math, caption cues, provenance flags) or Webtrah's structured SEO article format (frontmatter, JSON-LD, internal links) is error-prone when done manually.
4. **Quality & Compliance Drift:** Without an automated editorial gate, AI-assisted drafts easily accumulate em dashes, generic AI filler phrases, cannibalized keywords, unverified product specs, or missing AI disclosure flags.
5. **High Cost / Overkill SaaS Tools:** Commercial content-ops platforms lock users into expensive monthly subscriptions, opaque prompts, WordPress-only assumptions, or risky social auto-posting bots.

---

## 2. Product Vision & Target Users

### Primary Users
- **Solo Builder / Creator-Editor (Garin):** Manages Webtrah's upcoming blog growth and multiple Reelcraft short-form affiliate/education channels locally from a Linux workstation.
- **Small Editorial / Production Team (1 to 3 people):** Collaborates via Git-friendly markdown/JSON bundles and CLI workflows without cloud infrastructure overhead.
- **AI Coding / Content Agents:** Assist with topic research, structured drafting, schema projection, and quality auditing under strict specification-driven governance.

### Core Workflow Vision
A user drops a raw idea, keyword cluster, product URL/notes, or Webtrah feature theme into Contentforge:
1. Contentforge checks the local SQLite ledger for duplicates and keyword cannibalization.
2. It creates a canonical `ContentBrief` with structured sources, claims, target persona, and routing (`webtrah-blog`, `reelcraft-episode`, or **both in 1-to-Many Cascade**).
3. In either **Agent-Driven Mode** (zero API cost) or **BYOK LLM Mode**, projection adapters produce a validated Webtrah Article Package and/or Reelcraft Episode Package(s).
4. A deterministic **Quality Gate** scores SEO/readability, bans em dashes and AI-slop phrases, verifies claim provenance, and enforces Reelcraft `EpisodeSchema` v1.0 parity.
5. The human reviews the QA report and runs explicit **Approval** (`cf approve`).
6. Contentforge exports clean, ready-to-use bundles (plus optional Draft-Only HTTP push to Webtrah and safe folder export to Reelcraft's `content/episodes/`).

---

## 3. Core Capabilities (MVP v0.1)

### 3.1 Editorial State, Calendar & Topic Cluster Memory (SQLite WAL)
- Track every content item across an explicit lifecycle state machine:
  `IDEA -> RESEARCHED -> BRIEFED -> DRAFTED -> QA_PASSED -> APPROVED -> EXPORTED -> PUBLISHED` (plus `ARCHIVED` / `REJECTED`).
- Manage **Topic Clusters** (pillar vs. supporting articles for Webtrah; niche series for Reelcraft) and target publish dates.
- Detect duplicate slugs, overlapping primary keywords, and over-repeated affiliate product angles before drafting begins.

### 3.2 Canonical Master Brief (`ContentBrief` v1.0)
- Single source of truth storing: topic slug, pillar/cluster ID, content intent (`heritage-education`, `product-guide`, `affiliate-comparison`, `affiliate-review`, `general-education`), target channels (`webtrah-blog`, `reelcraft-episode`), audience persona, primary & secondary keywords, structured **Claim & Source Ledger** (each claim tagged with source URL/note and `verified: boolean`), and cascade rules.

### 3.3 Channel Projection Adapter A: Webtrah Blog (`webtrah-blog`)
- Generates a complete **Webtrah Article Package**:
  - `article.md`: Clean Indonesian Markdown with YAML frontmatter (`title`, `slug`, `excerpt`, `category`, `tags`, `primaryKeyword`, `secondaryKeywords`, `readingTimeMin`, `author`, `status: "draft"`, `publishedAt: null`, `seoTitle`, `metaDescription`, `canonicalPath`, `featuredImagePrompt`).
  - `article.json`: Canonical Zod-validated machine representation for Laravel ingestion.
  - `seo-schema.json`: Valid Schema.org JSON-LD (`Article` + optional `FAQPage` + `BreadcrumbList`).
  - `internal-links.json`: Verified internal link recommendations pointing strictly to real Webtrah public routes (`/panduan`, `/features`, `/about`, `/privasi`, `/ketentuan`, and existing published/planned `/blog/<slug>` cluster items).
- Supports optional authenticated **Draft-Only HTTP Push** (`POST <WEBTRAH_BLOG_API_URL>`) enforcing `status: "draft"`, dry-run preview, and idempotency key (`Idempotency-Key` header).

### 3.4 Channel Projection Adapter B: Reelcraft Video (`reelcraft-episode`)
- Generates a complete **Reelcraft Episode Package** strictly compliant with Reelcraft `EpisodeSchema` v1.0:
  - `episode.json`: Directly passes Reelcraft's Zod schema (`schemaVersion: "1.0"`, `brandId`, `archetype`, `visualStyle`, `canvas`, `provenance`, `hook`, `scenes`, `audio`, `captions`, `affiliateOffer`).
  - `voiceover-script.md`: Clean natural Indonesian reading script paced for 25 to 50 seconds with beat markers for human recording (or optional Reelcraft `edge-tts`).
  - `social-captions.md`: Platform-tailored post copy (TikTok, Instagram Reels, YouTube Shorts, Shopee Video) with honest affiliate disclosure (`#afiliasi`) where applicable and zero em dashes.
  - `handoff-manifest.json`: Provenance audit summary (`shopeeAiToggleRequired`, unverified claim check, target brand pack, next Reelcraft CLI commands).
- Supports safe **Reelcraft Workspace Export** copying `episode.json` (and scaffolding `assets/` directory) into `<REELCRAFT_ROOT>/content/episodes/<episode-id>/` with path-traversal protection and no-overwrite guard unless `--force` is explicitly provided.

### 3.5 1-to-Many COPE Content Cascade
- A single `ContentBrief` targeting both `webtrah-blog` and `reelcraft-episode` automatically tracks parent-child lineage in SQLite:
  - 1 Webtrah heritage pillar article can cascade into 1 to 3 focused Reelcraft educational episodes (sharing verified facts and cross-linking back to Webtrah's `/blog/<slug>` or `/panduan`).
  - 1 verified affiliate research brief can cascade into multiple Reelcraft angles (e.g., 1 `vs-comparison` episode + 1 `spec-breakdown` episode + social caption variants).

### 3.6 Deterministic Quality, SEO & Anti-Slop Gate
- Automated pre-approval check producing a structured `QualityReport` JSON + CLI summary:
  - **Hard Blockers (fail gate):** Em dash (`\u2014`) anywhere, Zod contract violation, Reelcraft `EpisodeSchema` v1.0 parity failure, unverified factual/product claims (`verified: false` when required), missing affiliate disclosure, duplicate slug/exact keyword cannibalization, broken/invented Webtrah internal route.
  - **Scored Checks & Warnings:** Indonesian AI-slop phrase detector, heading hierarchy (`H2`/`H3` structure), keyword placement (title, meta description, intro, headings), meta title/description length bounds, article depth/word count, caption cue length (`<= 42` chars), hook length (`<= 65` chars), and balanced pros/cons honesty.

### 3.7 Hybrid AI Execution & Research Grounding
- **Agent-Driven Mode (Default, Rp 0):** CLI prepares structured prompt/context bundles and scaffolds; the Antigravity/coding agent fills verified research and drafts directly through `.agents/workflows/produce-content.md`, then runs CLI validation and QA.
- **BYOK LLM Mode (Optional):** Pluggable `LlmProviderAdapter` supporting `gemini`, `openai`, `anthropic`, and `openrouter` using `.env` keys with structured JSON output parsing and retry/schema validation.
- **Research Grounding:** Optional pluggable web/SERP search hook (or manual/agent-provided source URLs/notes) with zero-API fallback so offline/local workflows always succeed.

---

## 4. Success Criteria (MVP v0.1)

1. Creating a cascade brief and projecting both a valid Webtrah Article Package and a valid Reelcraft Episode Package takes under 10 minutes end-to-end in Agent-Driven Producer Mode.
2. 100% of exported `episode.json` files pass Reelcraft's real `npm run validate:episode` check without manual schema fixes.
3. 100% of exported Webtrah packages contain valid YAML frontmatter, valid JSON-LD, verified internal routes, and zero em dashes or banned AI-slop openings.
4. No item can be exported or pushed via CLI without passing the Quality Gate and receiving explicit human approval (`APPROVED`), unless explicitly flagged `--dry-run`.
5. Running `npm run verify` executes all engineering checks (typecheck, lint, contract parity, unit/integration tests, pipeline smoke export, hygiene) with zero failures at Rp 0 cloud cost.

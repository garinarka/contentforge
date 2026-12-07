# Contentforge Product Constitution

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 1

---

## 1. Product Identity

Contentforge is a **Specification-Driven Multi-Channel Content Operations & Automation Engine** engineered to sustain editorial, SEO, and short-form video production for two companion products: **Webtrah** (private Nusantara family genealogy platform with an upcoming public SEO/editorial blog) and **Reelcraft** (multi-niche programmatic 9:16 animated video engine for affiliate marketing and education).

Its central product promise is:

> Research Once, Verify Truthfully, Project Cleanly to Webtrah Blog and Reelcraft Video Under Human Governance

Contentforge is not an automated spam blog farm, nor is it a black-box social auto-poster. It combines:

1. **Canonical Content Hub (COPE):** A single, structured, fact-checked `ContentBrief` that governs research sources, keyword clusters, claims, and audience intent before any prose or video script is drafted.
2. **Contract-Strict Channel Projection:** Modular adapters that transform one brief into a validated **Webtrah Article Package** (Markdown, frontmatter, JSON-LD, internal-link plan, optional Draft-Only push) and/or **Reelcraft Episode Package** (`episode.json` v1.0, voiceover script, captions, compliance manifest, safe workspace handoff).
3. **Deterministic Quality & Editorial Governance:** Automated linters for fact provenance, SEO structure, keyword cannibalization, zero em dashes, anti-AI-slop copy, and Reelcraft schema compliance, always gated by explicit human approval.

---

## 2. Constitutional Principles

### 2.1 Truth and Source Grounding Over Speed
Webtrah represents Nusantara family heritage and cultural scholarship; Reelcraft represents affiliate and educational trust. Contentforge must never fabricate historical dates, Javanese/Nusantara kinship rules, legal citations (such as UU PDP articles), product specifications, discounts, or customer reviews. Every factual claim must carry a traceable source or be explicitly flagged `verified: false` to block approval.

### 2.2 Hub-and-Spoke Separation (Create Once, Project Everywhere)
Topic intelligence, research notes, verified facts, and editorial calendar state belong strictly in the **Hub** (`ContentBrief` + SQLite state). Channel-specific formatting belongs strictly in **Projection Adapters** (`webtrah-blog` and `reelcraft-episode`). Adding a new channel or niche brand pack must never require rewriting core pipeline orchestration.

### 2.3 Human Editorial Authority Is Mandatory
AI accelerates ideation, clustering, research synthesis, drafting, and compliance linting. Humans own topic approval, factual sign-off, cultural nuance, affiliate truthfulness, and final publishing. No automated job may bypass the `QA_PASSED -> APPROVED` human gate.

### 2.4 Draft-Only External Push (Zero Autonomous Live Publishing)
When pushing content to Webtrah's Laravel Blog API, Contentforge may only submit `status: "draft"` payloads for review inside Filament or Webtrah's editorial workflow. For Reelcraft, Contentforge exports validated episode packages for local rendering and human upload. Contentforge must never auto-publish live blog pages or auto-post to TikTok, Instagram, YouTube, or Shopee.

### 2.5 Strict Downstream Contract Parity
Contentforge respects the sovereign domain rules of both sister repositories:
- **Webtrah alignment:** Warm Archival Heritage editorial voice, respectful Indonesian Nusantara terminology, zero fabricated genealogy examples disguised as real family records, clean internal linking to real Webtrah public routes (`/panduan`, `/features`, `/about`, `/privasi`, `/ketentuan`, `/blog/*`).
- **Reelcraft alignment:** 100% conformance with Reelcraft `EpisodeSchema` v1.0 (`zod@4.6.7`), including hook `<= 65` chars, caption cue `<= 42` chars, scene kind compatibility per archetype, duration `10s..90s`, honest `provenance` AI disclosure metadata, and balanced `honestCaveat` / `whoShouldSkip` affiliate ethics.

### 2.6 Anti-Slop Craftsmanship Over Generic AI Prose
Output must read like a thoughtful Indonesian editor or practitioner, never like recognizable AI filler. Em dashes (`\u2014`), cliched openings ("Di era digital saat ini...", "Tahukah kamu...", "Mari kita selami..."), hollow superlatives, and padded SEO fluff are treated as hard or scored quality defects.

### 2.7 Anti-Cannibalization and Editorial Memory
Content automation fails when pipelines repeatedly produce overlapping articles or redundant product scripts. Contentforge maintains a durable local SQLite memory of topic clusters, slugs, target primary keywords, internal link graphs, and exported episodes so every new piece complements existing assets instead of competing with them.

### 2.8 Hybrid AI Sovereignty (Zero Forced SaaS Lock-In)
The engine must operate fully in **Agent-Driven Mode** (executed inside Antigravity or coding-agent sessions at Rp 0 extra API cost) while cleanly supporting optional **BYOK LLM Adapters** (`gemini`, `openai`, `anthropic`, `openrouter`) and optional SERP providers configured strictly via local `.env`.

### 2.9 Local-First, Zero Unnecessary Infrastructure
MVP operations must run on a standard developer workstation using Node.js, local SQLite (WAL mode), and filesystem bundles at Rp 0 recurring server cost. External databases, web dashboards, Redis queues, or cloud hosting must not be added until measured operational load justifies an accepted ADR.

### 2.10 Secret Hygiene and Safe Filesystem Boundaries
API keys, bearer tokens, and cross-repo filesystem paths must be isolated in ignored `.env` configuration. All file exports and cross-repo writes (such as exporting to Reelcraft's `content/episodes/`) must enforce strict path-traversal containment and overwrite protection.

---

## 3. Non-Negotiable Prohibited Behaviors

Contentforge must never be designed or configured to:

1. Auto-publish live articles to Webtrah production without human editorial approval inside Webtrah.
2. Auto-post videos, captions, or comments to TikTok, Instagram, YouTube, or Shopee using unofficial browser automation or account-risking bots.
3. Scrape and plagiarize third-party blog posts or copyrighted creator scripts verbatim.
4. Fabricate historical genealogy records, fake cultural citations, fake product benchmarks, or unverified medical/financial promises.
5. Automatically flip `verified: true` or `productClaimsVerified: true` on claims that have not been verified by a human or primary official source.
6. Commit `.env` secrets, API keys, or Webtrah bearer tokens into source control, SQLite fixtures, or exported content packages.

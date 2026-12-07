# Compliance & Fact Integrity Rules

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 3

---

## 1. Purpose

Contentforge feeds two high-trust domains: **Webtrah** (family heritage, Nusantara culture, Indonesian UU PDP privacy) and **Reelcraft** (TikTok, Instagram Reels, YouTube Shorts, Shopee Video affiliate and educational channels). This specification defines non-negotiable compliance and factual integrity invariants (`FACT-001` through `FACT-006`).

---

## 2. Mandatory Rules

### `FACT-001` Source-Backed Claim Ledger `[BLOCKER]`
- Every non-opinion factual claim (`historical-cultural`, `legal-privacy`, `product-spec`, `pricing-offer`, `statistic`) stored in a `ContentBrief` MUST record either:
  - A verifiable `sourceRef` (official product detail page URL, academic/cultural reference, statutory law citation such as UU No. 27 Tahun 2022, Webtrah repository doc path, or hands-on test note), OR
  - `sourceType: "unverified-note"` with `verified: false`.
- **Blocking Rule:** A brief cannot pass `QA_PASSED` if any `historical-cultural`, `legal-privacy`, `product-spec`, `pricing-offer`, or `statistic` claim remains `verified: false`.
- **AI Restriction:** AI agents may populate `sourceRef` from real inspected sources, but MUST leave `verified: false` for any product spec, live price, or historical claim that requires human verification against a live primary page.

### `FACT-002` Webtrah Genealogy & Cultural Truthfulness `[BLOCKER]`
- Articles written for Webtrah must never invent fictional family lineages presented as real historical Indonesian families. Illustrative examples (for instance, demonstrating how to calculate *Misanan* or record an approximate year `c. 1920`) must be explicitly framed as illustrative diagrams (*contoh ilustratif*).
- Privacy and legal articles referencing Indonesian **UU PDP** must never fabricate article numbers (*Pasal*) or legal penalties without verified statutory citation.
- Webtrah feature descriptions must accurately reflect real shipped capabilities documented in `/home/garin/projects/webtrah/README.md` (never claiming unbuilt features as currently live).

### `FACT-003` Reelcraft Affiliate & Product Claim Integrity `[BLOCKER]`
- Mirrors Reelcraft `COMP-004` and `FUN-004` / `FUN-005`:
  - If `affiliateOffer.ctaType !== 'none'`, `provenance.productClaimsVerified` MUST be `true` before approval and handoff.
  - Never invent product discounts, "termurah se-Indonesia" superlatives, fake ratings, fake customer testimonials, or unverified medical/financial return guarantees.
  - `affiliateOffer.disclosureText` must be non-empty (default `"Tautan afiliasi"`) whenever `ctaType !== 'none'`, and `social-captions.md` must include clear affiliate disclosure (`#afiliasi` or `"Tautan afiliasi"`).

### `FACT-004` Hybrid Voiceover & AI Disclosure Honesty `[BLOCKER]`
- Mirrors Reelcraft `COMP-003` and `ADR-0004`:
  - Every `reelcraft-episode` projection must declare `provenance.voiceoverSource` (`'human' | 'tts' | 'hybrid'`) and `provenance.visualSource` (`'code-motion' | 'hybrid-real-footage' | 'ai-assisted'`).
  - Whenever `voiceoverSource` is `'tts'` or `'hybrid'`, `provenance.ttsProvider` MUST be non-empty.
  - `handoff-manifest.json` MUST compute `shopeeAiToggleRequired = (voiceoverSource !== 'human' || visualSource === 'ai-assisted')` identically to Reelcraft's `PublishManifest` rule.

### `FACT-005` Mandatory Human Approval & Draft-Only Push Boundary `[BLOCKER]`
- Contentforge CLI and AI agents must NEVER auto-approve drafts.
- External HTTP push to Webtrah's Laravel Blog API MUST hardcode `status: "draft"` in the outgoing JSON payload and reject any attempt (via CLI flags or payload edits) to push `status: "published"`.
- Contentforge must NEVER integrate unofficial social-media auto-posting scripts or headless browser uploaders for TikTok, Instagram, YouTube, or Shopee.

### `FACT-006` Secret Hygiene & Cross-Repo Path Containment `[BLOCKER]`
- API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENROUTER_API_KEY`, `WEBTRAH_BLOG_API_TOKEN`) must be loaded solely from environment variables / gitignored `.env` files, never logged in cleartext, and never embedded in SQLite rows, manifests, or exported bundles.
- All local and cross-repo filesystem exports (including `<REELCRAFT_ROOT>/content/episodes/<episode-id>/`) must resolve canonical absolute paths, verify containment within the configured allowed root, reject `..` traversal or symlink escapes, and refuse to overwrite existing episode folders unless `--force` is explicitly provided by the human operator.

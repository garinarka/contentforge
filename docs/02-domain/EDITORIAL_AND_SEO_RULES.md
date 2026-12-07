# Editorial & SEO Governance Rules

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 3

---

## 1. Purpose

This specification defines the mandatory editorial, SEO, anti-cannibalization, and copywriting rules enforced by Contentforge across both **Webtrah Blog** and **Reelcraft Video** outputs. Rules marked `[BLOCKER]` fail the Quality Gate automatically; rules marked `[WARNING]` deduct score and surface actionable feedback.

---

## 2. Webtrah Blog Editorial & SEO Rules

### `EDIT-001` Warm Archival Heritage Voice (Webtrah)
- Articles for Webtrah must use natural, dignified, clear **Indonesian** fitting Webtrah's *Warm Archival Heritage* identity: warm, scholarly yet accessible to families across generations, never clickbait, never overly corporate, and never sensationalist.
- Nusantara kinship and cultural terms (*Trah*, *Silsilah*, *Buyut*, *Canggah*, *Wareng*, *Misanan*, *Buku Induk*) must be explained accurately and respectfully, noting regional variations where relevant (for example, Javanese vs. Sundanese vs. Batak *Marga* usage).

### `EDIT-002` SEO Metadata Discipline `[BLOCKER / WARNING]`
- `seoTitle`: `30` to `65` characters (`[BLOCKER]` if missing or `> 75` chars; `[WARNING]` outside `30..65`), must contain the normalized `primaryKeyword` or its exact core phrase.
- `metaDescription`: `110` to `160` characters (`[BLOCKER]` if missing or `> 175` chars; `[WARNING]` outside `110..160`), natural Indonesian call-to-read without clickbait.
- `slug`: lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`), max `80` characters, free of stopword clutter.
- `canonicalPath`: must equal `/blog/<slug>`.

### `EDIT-003` Article Structure, Readability & Structured Data `[BLOCKER / WARNING]`
- **Heading Hierarchy:** Article body must use `H2` (`##`) and `H3` (`###`) cleanly without skipping levels (`H2 -> H4`) and must NOT repeat an `H1` inside the Markdown body (Webtrah's page template renders `title` as the sole `H1`).
- **Minimum Depth:** Pillar/educational Webtrah articles target `800` to `2,200` words (`[BLOCKER]` if `< 450` words for a full blog post; `[WARNING]` if `< 800` words).
- **Scannable Paragraphs:** Prefer concise paragraphs (2 to 4 sentences), concrete examples, and comparison tables or bullet lists where helpful for multi-generational readers.
- **Schema.org JSON-LD (`[BLOCKER]`):** Every Webtrah package must include valid `Article` JSON-LD (headline, description, dateModified, inLanguage `"id-ID"`, author, publisher `"Webtrah"`) plus `BreadcrumbList` and optional `FAQPage` only when genuine reader FAQs exist in the body.

### `EDIT-004` Anti-Cannibalization & Topic Cluster Discipline `[BLOCKER / WARNING]`
- Every brief belongs to a registered `TopicCluster`.
- **Exact Duplicate Block (`[BLOCKER]`):** Two active briefs targeting the same channel cannot share the same `slug` or the exact same normalized `primaryKeyword`.
- **Semantic Overlap Warning (`[WARNING]`):** Token Jaccard similarity `>= 0.60` between a new `primaryKeyword` and any existing active Webtrah brief triggers a cannibalization warning requiring explicit differentiation (or updating the existing article instead of creating a competing post).

### `EDIT-005` Verified Webtrah Internal Link Graph `[BLOCKER]`
- Every Webtrah article should link contextually to `2` to `5` verified internal destinations:
  - Approved static Webtrah public routes: `/`, `/about`, `/features`, `/panduan`, `/privasi`, `/ketentuan`.
  - Registered `/blog/<slug>` items present in Contentforge's SQLite ledger (excluding self-links).
- Inventing non-existent routes (e.g., `/pricing`, `/download-app`, `/blog/invented-slug`) is a `[BLOCKER]`.

---

## 3. Cross-Channel Anti-Slop & Copy Hygiene Rules

### `EDIT-006` Zero Em Dashes & Anti-AI-Slop Filter `[BLOCKER / WARNING]`
- **Em Dash Ban (`[BLOCKER]`):** The Unicode em dash (`\u2014`) is strictly forbidden across all fields: briefs, Markdown articles, frontmatter, JSON-LD, Reelcraft `episode.json`, voiceover scripts, social captions, documentation, and commit messages. Use commas, colons, periods, parentheses, or standard hyphens instead.
- **Banned AI-Slop Openers & Filler (`[WARNING]` or `[BLOCKER]` in opening hook/paragraph):** Reject stereotypical Indonesian and English AI openings and buzzwords:
  - Indonesian banned patterns: `"Di era digital saat ini"`, `"Di tengah pesatnya perkembangan"`, `"Tahukah kamu?"` (as generic opener), `"Mari kita selami"`, `"Tidak dapat dipungkiri bahwa"`, `"Kesimpulannya, ..."`, `"Dalam artikel ini, kita akan membahas"`, `"Bukan lagi rahasia"`.
  - English/loanword slop: `"Game changer"`, `"Revolutionary"`, `"Unlock the power of"`, `"Dive deep into"`, `"Seamless experience"`, `"Delve into"`.
- **Natural Opening Requirement:** Open Webtrah articles with a concrete family scenario, cultural insight, or specific problem; open Reelcraft videos with a sharp 3-second friction, curiosity gap, or direct comparison hook.

---

## 4. Reelcraft Short-Form Editorial & Script Rules

### `EDIT-007` Reelcraft Pacing, Character Budgets & Conversion Ethics `[BLOCKER]`
Every `reelcraft-episode` projection must enforce Reelcraft's proven readability and retention rules:
- `hook.durationSec`: `1.5` to `4.0` seconds; `hook.headline`: `<= 65` characters.
- `scenes`: `1` to `8` scenes, each `1.5` to `12.0` seconds, with total planned duration `10.0` to `90.0` seconds (target sweet spot: `25` to `50` seconds; `[WARNING]` above `60` seconds).
- `captions`: every `CaptionCue.text` must be `<= 42` characters (targeting 2 to 4 words per mobile beat) with strictly monotonic timestamps (`endSec > startSec`, no negative overlap beyond `0.05s`).
- **Natural Spoken Indonesian:** `voiceover-script.md` must read aloud cleanly at ~135 to 160 words per minute (roughly 60 to 120 words for a 30 to 45 second episode).
- **Balanced Affiliate Honesty:** Every `vs-comparison` episode requires a grounded `honestCaveat`, and every `spec-breakdown` episode requires a candid `whoShouldSkip` statement so recommendations build durable viewer trust.

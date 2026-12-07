# Contentforge Quality Gate & Engineering QA Baseline

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## 1. Purpose

This specification defines two complementary quality contracts:
1. **Runtime Content Quality Gate (`cf qa`):** Deterministic editorial, SEO, anti-slop, fact-integrity, and Reelcraft parity verification run on every content item before human approval (`ADR-0006`).
2. **Engineering Verification Pipeline (`npm run verify`):** Non-negotiable 6-stage CI-parity verification required before declaring any engineering bundle `DONE`.

---

## 2. Runtime Content Quality Gate (`cf qa`)

Every `cf qa --id=<brief-id>` run computes a deterministic score (`0..100`), a list of hard `blockers`, and advisory `warnings`:

### 2.1 Hard Blockers (`blockers.length > 0` => FAIL regardless of score)
| Rule ID | Scope | Check Description |
| :--- | :--- | :--- |
| `QA-BLK-001` | All | Canonical `ContentBriefSchema` v1.0 validation passes |
| `QA-BLK-002` | All | Recursive zero-em-dash (`\u2014`) check across brief, projections, scripts, captions |
| `QA-BLK-003` | All | All non-opinion claims in `ClaimRecord[]` have `verified === true` and valid `sourceRef` |
| `QA-BLK-004` | All | No exact duplicate slug or exact normalized `primaryKeyword` collision in SQLite |
| `QA-BLK-005` | Webtrah | `WebtrahArticleSchema` v1.0 passes with `status === "draft"` and `canonicalPath === "/blog/" + slug` |
| `QA-BLK-006` | Webtrah | No `# ` (`H1`) inside `bodyMarkdown`, at least 2 `H2` headings, no skipped heading levels, body `>= 450` words |
| `QA-BLK-007` | Webtrah | All `internalLinks` resolve strictly to verified Webtrah static routes or registered `/blog/<slug>` items |
| `QA-BLK-008` | Webtrah | Valid JSON-LD (`Article` + `BreadcrumbList`, plus `FAQPage` if `faqItems` non-empty) |
| `QA-BLK-009` | Reelcraft | `ReelcraftEpisodeSchema` v1.0 passes (exact Reelcraft parity: duration `10..90s`, hook `<= 65` chars, captions `<= 42` chars, monotonic cues, archetype-scene match) |
| `QA-BLK-010` | Reelcraft | Provenance & affiliate compliance: `ttsProvider` set if TTS/hybrid, `productClaimsVerified === true` and disclosure present if `ctaType !== 'none'` |

### 2.2 Scored Advisory Checks (`score` starts at `100`, deductions per warning; pass requires `score >= 80` AND `blockers.length === 0`)
- **Anti-AI-Slop Phrase Check (`-10` per opening slop hit, `-5` per body slop hit):** Detects banned Indonesian/English filler phrases (`EDIT-006`).
- **SEO Metadata Length Bounds (`-5` each):** `seoTitle` outside `30..65` chars or missing primary keyword; `metaDescription` outside `110..160` chars.
- **Keyword Cannibalization Overlap (`-10`):** Token Jaccard similarity `>= 0.60` with an existing active Webtrah brief.
- **Article Depth Target (`-5`):** Webtrah article body between `450` and `799` words (below `800` recommended pillar depth).
- **Reelcraft Sweet-Spot Pacing (`-5`):** Episode duration `> 60s` or voiceover script word count outside `50..160` words.
- **Affiliate Caveat Quality (`-5`):** Missing `honestCaveat` / `whoShouldSkip` nuance on affiliate episodes.

---

## 3. Engineering Verification Pipeline (`npm run verify`)

Before declaring any engineering code bundle complete (`BUNDLE-001` onwards), execute one fresh, uninterrupted run of `npm run verify`:

1. **`npm run typecheck`** (`tsc --noEmit`): Zero TypeScript strict-mode errors.
2. **`npm run lint`** (`eslint .`): Zero lint or unused-symbol violations.
3. **`npm run validate:contracts`** (`tsx scripts/validate-contracts.ts`): Validates all committed sample briefs (`content/samples/`), runs SQLite migrations on an ephemeral in-memory/temp DB, and asserts Reelcraft `EpisodeSchema` v1.0 parity fixtures.
4. **`npm run test`** (`vitest run`): Executes all unit and integration tests (schemas, SQLite migrations & state machine, cannibalization math, anti-slop/SEO linters, Webtrah JSON-LD & Draft-Only push mock, Reelcraft workspace path-traversal safety, BYOK LLM adapter error/redaction handling).
5. **`npm run verify:pipeline`** (`tsx scripts/verify-pipeline.ts`): Executes an end-to-end smoke run on the reference cascade sample (`Brief -> QA -> Approve -> Export Webtrah Bundle + Export Reelcraft Bundle`) into a clean temp output directory and verifies every generated file.
6. **`npm run verify:hygiene`** (`tsx scripts/verify-hygiene.ts`): Scans tracked source, docs, and sample content files for forbidden em dashes (`\u2014`) and accidental secret patterns (API key prefixes, bearer tokens).

Additionally verify `git diff --check` is clean before committing. No stage may be skipped or weakened to force a pass.

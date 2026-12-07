# Canonical ContentBrief Contract (Hub v1.0)

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## 1. Purpose

This document defines the canonical **Master Brief** JSON contract (`CONTENT_BRIEF_CONTRACT` v1.0) that serves as the Single Source of Truth for every content unit in Contentforge before projection into Webtrah Blog articles and/or Reelcraft Episodes.

---

## 2. Brief Folder Layout

Each active brief lives in its own self-contained folder under `workspace/briefs/<brief-id>/` (or `content/samples/<brief-id>/` for committed reference fixtures):

```text
workspace/briefs/2026-12-kekerabatan-nusantara/
├── brief.json                       # Required: Canonical Hub ContentBrief v1.0
├── notes.md                         # Optional: Raw user brain-dump or research notes
├── projections/
│   ├── webtrah-article.json         # Optional: Drafted WebtrahArticle v1.0 payload
│   └── reelcraft/
│       ├── 2026-12-istilah-canggah-wareng.json   # Optional: Projected Reelcraft Episode v1.0
│       └── 2026-12-beda-misanan-mindhoan.json    # Optional: Second cascade Episode v1.0
└── qa-report.json                   # Generated: Latest deterministic QualityReport
```

Naming convention for `<brief-id>`: lowercase kebab-case `YYYY-MM-<short-slug>` (regex: `^[a-z0-9]+(?:-[a-z0-9]+)*$`).

---

## 3. Canonical `brief.json` Structure

```json
{
  "schemaVersion": "1.0",
  "id": "2026-12-kekerabatan-nusantara",
  "clusterId": "webtrah-kekerabatan-nusantara",
  "intent": "heritage-education",
  "targets": ["webtrah-blog", "reelcraft-episode"],
  "language": "id",
  "primaryKeyword": "istilah kekerabatan jawa buyut canggah wareng",
  "secondaryKeywords": [
    "urutan generasi silsilah jawa",
    "arti canggah dan wareng",
    "cara mencatat trah keluarga"
  ],
  "audiencePersona": "Anggota keluarga Indonesia usia 25-55 tahun yang ingin menyusun silsilah keluarga besar secara akurat",
  "coreThesis": "Memahami 10 tingkat generasi silsilah Jawa membantu keluarga mencatat arsip Trah tanpa tertukar antara garis ke atas dan ke bawah.",
  "scheduledDate": "2026-12-15",
  "claims": [
    {
      "id": "claim-01",
      "category": "historical-cultural",
      "statement": "Dalam tradisi silsilah Jawa klasik, urutan generasi ke atas meliputi Bapak/Ibu, Simbah, Buyut, Canggah, Wareng, Udheg-udheg, Gantung Siwur, Petarangan Bobrok, hingga Gropak Senthe.",
      "sourceType": "webtrah-internal-doc",
      "sourceRef": "webtrah:/panduan",
      "verified": true,
      "verifiedBy": "garin",
      "verifiedAt": "2026-12-07T12:00:00Z"
    }
  ],
  "webtrahPlan": {
    "category": "panduan-silsilah",
    "desiredWordCount": 1200,
    "internalLinkTargets": ["/panduan", "/features"],
    "includeFaq": true
  },
  "reelcraftPlans": [
    {
      "episodeId": "2026-12-urutan-buyut-canggah-wareng",
      "brandId": "editorial-paper",
      "archetype": "explainer-hook",
      "visualStyle": "neo-window",
      "funnelStage": "tofu-education",
      "angle": "Kenapa generasi ke-4 disebut Canggah dan bagaimana cara mudah menghafal 5 tingkat pertama",
      "voiceoverSource": "human",
      "ctaType": "link-bio"
    }
  ]
}
```

---

## 4. Strict Validation Invariants (Zod v4)

1. `schemaVersion` MUST equal `"1.0"`.
2. `id` and `clusterId` MUST be lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
3. `targets` MUST contain at least one unique target from `['webtrah-blog', 'reelcraft-episode']`.
4. **Target Plan Consistency:**
   - If `'webtrah-blog'` is in `targets`, `webtrahPlan` MUST be provided.
   - If `'reelcraft-episode'` is in `targets`, `reelcraftPlans` MUST be an array of `1` to `5` episode plans with unique `episodeId` values.
5. **Claim Ledger Integrity:**
   - `claims` must contain at least `1` entry for `heritage-education`, `product-guide`, `affiliate-comparison`, and `affiliate-review` intents.
   - Claim IDs must be unique within the brief.
   - Whenever `verified === true`, both `sourceRef` (non-empty) and `verifiedBy` (non-empty) MUST be present (except `editorial-opinion`).
6. **Zero Em Dashes:** Recursive scan over all text fields in `brief.json` rejects `\u2014`.

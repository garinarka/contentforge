# Webtrah Blog Output & Draft Push Contract (v1.0)

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## 1. Purpose

This specification defines the canonical output bundle and optional Draft-Only HTTP Ingestion API contract between **Contentforge** and **Webtrah** (`/home/garin/projects/webtrah`, Laravel 13 + PostgreSQL 16 + Inertia/Vue 3 + Filament v5). Because Webtrah's blog feature is planned for upcoming implementation, this contract serves as the clean, durable interface both repositories can build against independently.

---

## 2. Exported Bundle Layout (`out/webtrah/<slug>/`)

```text
out/webtrah/2026-12-kekerabatan-nusantara/
├── article.md             # Clean Indonesian Markdown with YAML frontmatter (status: draft)
├── article.json           # Canonical Zod-validated WebtrahArticle v1.0 payload
├── seo-schema.json        # Valid Schema.org JSON-LD graph (Article + BreadcrumbList + optional FAQPage)
├── internal-links.json    # Verified internal link manifest (target routes + anchor suggestions)
└── export-manifest.json   # SHA-256 content hash, approval ID, claim verification audit
```

---

## 3. Canonical `WebtrahArticleSchema` v1.0 Fields

```json
{
  "schemaVersion": "1.0",
  "briefId": "2026-12-kekerabatan-nusantara",
  "slug": "istilah-kekerabatan-jawa-buyut-canggah-wareng",
  "status": "draft",
  "language": "id-ID",
  "title": "Urutan Istilah Kekerabatan Jawa: Dari Buyut, Canggah, hingga Gropak Senthe",
  "excerpt": "Panduan lengkap memahami 10 tingkat generasi silsilah Jawa agar pencatatan arsip Trah keluarga tetap akurat lintas generasi.",
  "category": "panduan-silsilah",
  "tags": ["silsilah-jawa", "trah", "kekerabatan-nusantara", "arsip-keluarga"],
  "author": {
    "name": "Tim Editorial Webtrah",
    "role": "Redaksi Arsip Keluarga"
  },
  "seo": {
    "seoTitle": "Istilah Kekerabatan Jawa: Buyut, Canggah hingga Gropak Senthe",
    "metaDescription": "Pelajari urutan 10 generasi silsilah Jawa dari Buyut sampai Gropak Senthe beserta cara mencatatnya secara rapi di arsip Trah keluarga.",
    "primaryKeyword": "istilah kekerabatan jawa buyut canggah wareng",
    "secondaryKeywords": ["urutan generasi silsilah jawa", "arti canggah dan wareng"],
    "canonicalPath": "/blog/istilah-kekerabatan-jawa-buyut-canggah-wareng"
  },
  "featuredImage": {
    "altText": "Ilustrasi bagan urutan generasi silsilah keluarga Nusantara bergaya arsip kertas hangat",
    "promptBrief": "Warm archival botanical heritage diagram of multi-generational Nusantara family tree on alabaster paper with forest emerald ink accents, clean editorial print aesthetic"
  },
  "bodyMarkdown": "## Mengapa Urutan Generasi Sering Tertukar?\\n\\n...",
  "faqItems": [
    {
      "question": "Apa perbedaan antara Canggah dan Wareng dalam silsilah Jawa?",
      "answer": "Canggah adalah generasi keempat di atas atau di bawah kita, sedangkan Wareng adalah generasi kelima."
    }
  ],
  "internalLinks": [
    {
      "path": "/panduan",
      "anchorText": "Panduan Kekerabatan Nusantara Webtrah",
      "reason": "Referensi interaktif tingkat kekerabatan yang dapat diekspor ke PNG/PDF"
    },
    {
      "path": "/features",
      "anchorText": "Fitur kalkulator hubungan keluarga Webtrah",
      "reason": "Menghubungkan pembaca ke fitur kalkulator kekerabatan dua arah"
    }
  ],
  "readingTimeMin": 6,
  "claimIds": ["claim-01"]
}
```

---

## 4. Hard Schema & Editorial Invariants

1. `status` MUST be the literal `"draft"` (Zod `z.literal('draft')`). Contentforge schemas cannot even represent `"published"` in an outbound push payload (`FACT-005`).
2. `slug` must be lowercase kebab-case (`<= 80` chars) and `seo.canonicalPath` MUST equal `/blog/${slug}`.
3. `bodyMarkdown` MUST NOT contain a level-1 heading (`# `) because Webtrah's Inertia/Vue layout renders `title` as the sole `<h1>`.
4. `bodyMarkdown` MUST contain at least two `## ` (`H2`) sections and must not skip heading levels (`H2 -> H4`).
5. Every `internalLinks[i].path` MUST either match an approved Webtrah static public route (`/`, `/about`, `/features`, `/panduan`, `/privasi`, `/ketentuan`) OR exist as another registered Webtrah article slug in Contentforge's SQLite ledger (excluding self-links).
6. Zero em dashes (`\u2014`) across all fields.

---

## 5. Optional Authenticated Draft-Only HTTP Push Protocol

When Webtrah ships its blog ingestion endpoint (e.g., `POST /api/v1/internal/blog-drafts` in Laravel), Contentforge's `draft-push.client.ts` follows this strict protocol:

- **Endpoint & Auth:** Configured strictly via `.env` (`WEBTRAH_BLOG_API_URL`, `WEBTRAH_BLOG_API_TOKEN`). Never hardcoded.
- **Headers:**
  - `Authorization: Bearer <WEBTRAH_BLOG_API_TOKEN>`
  - `Content-Type: application/json`
  - `Accept: application/json`
  - `Idempotency-Key: cf-<briefId>-<contentHash16>`
- **Body:** The Zod-validated `WebtrahArticle` JSON (with `status: "draft"` re-asserted immediately prior to transmission) plus `seoSchemaJsonLd` and `approvalAudit` (`approvalId`, `reviewer`, `decidedAt`).
- **Dry-Run Support:** `cf export --id=<id> --push-webtrah --dry-run` prints the sanitized request summary (with token redacted) and exits `0` without making any network call.
- **Fail-Closed Behavior:** Non-2xx responses or network errors fail cleanly, record the failed attempt in the SQLite `exports` table, and never fabricate success.

import { describe, expect, it } from 'vitest';
import { WebtrahArticleSchema, analyzeMarkdownHeadings } from '../src/contracts/index.js';

function makeValidWebtrahArticle() {
  return {
    schemaVersion: '1.0' as const,
    briefId: '2026-12-kekerabatan-nusantara',
    slug: 'istilah-kekerabatan-jawa-buyut-canggah',
    status: 'draft' as const,
    language: 'id-ID' as const,
    title: 'Urutan Istilah Kekerabatan Jawa: Dari Buyut hingga Gropak Senthe',
    excerpt: 'Panduan lengkap memahami 10 tingkat generasi silsilah Jawa agar arsip Trah keluarga tetap akurat.',
    category: 'panduan-silsilah',
    tags: ['silsilah-jawa', 'trah', 'arsip-keluarga'],
    author: {
      name: 'Tim Editorial Webtrah',
      role: 'Redaksi Arsip Keluarga',
    },
    seo: {
      seoTitle: 'Istilah Kekerabatan Jawa: Buyut, Canggah hingga Gropak Senthe',
      metaDescription:
        'Pelajari urutan 10 generasi silsilah Jawa dari Buyut sampai Gropak Senthe beserta panduan mencatatnya secara rapi di arsip Trah.',
      primaryKeyword: 'istilah kekerabatan jawa buyut canggah',
      secondaryKeywords: ['urutan generasi silsilah jawa'],
      canonicalPath: '/blog/istilah-kekerabatan-jawa-buyut-canggah',
    },
    featuredImage: {
      altText: 'Diagram urutan generasi silsilah keluarga Nusantara bergaya arsip kertas hangat',
      promptBrief: 'Warm archival botanical heritage diagram of Nusantara family lineage on alabaster paper',
    },
    bodyMarkdown: [
      '## Mengapa Urutan Generasi Sering Tertukar?',
      '',
      'Banyak keluarga besar di Indonesia masih menyimpan catatan silsilah secara lisan atau di buku tulis lama.',
      '',
      '### Contoh Ilustratif Pencatatan',
      '',
      'Sebagai contoh ilustratif, kakek buyut berada pada generasi ketiga di atas kita.',
      '',
      '## Cara Mencatat Arsip Trah Secara Rapi',
      '',
      'Gunakan format tanggal historis yang mempertahankan ketidakpastian tahun perkiraan.',
    ].join('\n'),
    faqItems: [
      {
        question: 'Apa beda Canggah dan Wareng dalam silsilah Jawa?',
        answer: 'Canggah adalah generasi keempat, sedangkan Wareng adalah generasi kelima dari posisi kita.',
      },
    ],
    internalLinks: [
      {
        path: '/panduan',
        anchorText: 'Panduan Kekerabatan Nusantara Webtrah',
        reason: 'Referensi interaktif tingkat kekerabatan Nusantara',
      },
      {
        path: '/features',
        anchorText: 'Kalkulator hubungan keluarga dua arah',
        reason: 'Menjelaskan fitur kalkulator kekerabatan Webtrah',
      },
    ],
    readingTimeMin: 6,
    claimIds: ['claim-01'],
  };
}

describe('WebtrahArticleSchema v1.0', () => {
  it('accepts a valid draft-only Webtrah article with clean headings and verified routes', () => {
    const parsed = WebtrahArticleSchema.parse(makeValidWebtrahArticle());
    expect(parsed.status).toBe('draft');
    expect(parsed.seo.canonicalPath).toBe(`/blog/${parsed.slug}`);
  });

  it('rejects non-draft status and mismatched canonical paths', () => {
    const liveAttempt = { ...makeValidWebtrahArticle(), status: 'published' };
    expect(WebtrahArticleSchema.safeParse(liveAttempt).success).toBe(false);

    const wrongCanonical = makeValidWebtrahArticle();
    wrongCanonical.seo.canonicalPath = '/blog/slug-berbeda';
    expect(WebtrahArticleSchema.safeParse(wrongCanonical).success).toBe(false);
  });

  it('rejects H1 inside bodyMarkdown, skipped heading levels, and invalid/self internal links', () => {
    const withH1 = makeValidWebtrahArticle();
    withH1.bodyMarkdown = `# Judul Ganda\n\n${withH1.bodyMarkdown}`;
    expect(WebtrahArticleSchema.safeParse(withH1).success).toBe(false);

    const skippedHeading = makeValidWebtrahArticle();
    skippedHeading.bodyMarkdown = '## Bagian Satu\n\nParagraf pembuka yang cukup panjang untuk memenuhi batas minimum karakter.\n\n#### Lompat Ke H4\n\n## Bagian Dua\n\nPenutup yang rapi.';
    expect(WebtrahArticleSchema.safeParse(skippedHeading).success).toBe(false);

    const inventedLink = makeValidWebtrahArticle();
    inventedLink.internalLinks = [
      { path: '/pricing', anchorText: 'Lihat paket harga', reason: 'Route tidak ada di Webtrah' },
    ];
    expect(WebtrahArticleSchema.safeParse(inventedLink).success).toBe(false);

    const selfLink = makeValidWebtrahArticle();
    selfLink.internalLinks = [
      {
        path: `/blog/${selfLink.slug}`,
        anchorText: 'Link ke diri sendiri',
        reason: 'Tidak boleh self-link',
      },
    ];
    expect(WebtrahArticleSchema.safeParse(selfLink).success).toBe(false);
  });

  it('ignores fenced code blocks during heading analysis and rejects em dashes', () => {
    const md = '## Bagian 1\n\n```bash\n# bukan heading\n```\n\n## Bagian 2\n\nIsi artikel.';
    const analysis = analyzeMarkdownHeadings(md);
    expect(analysis.h1Count).toBe(0);
    expect(analysis.h2Count).toBe(2);
    expect(analysis.skippedLevels).toEqual([]);

    const withEmDash = makeValidWebtrahArticle();
    withEmDash.excerpt = `Arsip keluarga${'\u2014'}rapi dan tahan lintas generasi sepanjang masa.`;
    expect(WebtrahArticleSchema.safeParse(withEmDash).success).toBe(false);
  });
});

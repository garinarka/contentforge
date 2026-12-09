import { describe, expect, it } from 'vitest';
import type { ContentBrief, ReelcraftEpisode, WebtrahArticle } from '../src/contracts/index.js';
import { evaluateQualityGate } from '../src/quality/index.js';

function makeLongIndonesianBody(extraParagraphs = 0): string {
  const baseParagraph =
    'Keluarga besar di Jawa dan wilayah Nusantara lainnya memiliki sistem penyebutan generasi yang tersusun rapi sejak berabad lampau. ' +
    'Pencatatan nama leluhur, tahun lahir perkiraan, dan hubungan antar cabang membantu generasi muda mengenali akar keluarga tanpa mengandalkan ingatan lisan semata. ' +
    'Saat menyusun buku induk keluarga, pisahkan antara catatan yang sudah memiliki bukti dokumen resmi dan keterangan lisan yang masih bersifat perkiraan tahun.';

  const sections = [
    '## Mengapa Urutan Generasi Sering Tertukar?',
    '',
    baseParagraph,
    '',
    'Sebagai contoh ilustratif, banyak anggota keluarga masih menukar posisi Buyut dengan Canggah ketika menggambar bagan tiga generasi ke atas.',
    '',
    '### Perbedaan Buyut, Canggah, dan Wareng',
    '',
    baseParagraph,
    '',
    baseParagraph,
    '',
    '## Langkah Praktis Merapikan Arsip Trah Keluarga',
    '',
    baseParagraph,
    '',
    baseParagraph,
    '',
    baseParagraph,
    '',
    baseParagraph,
    '',
    baseParagraph,
    '',
    baseParagraph,
  ];

  for (let i = 0; i < extraParagraphs; i += 1) {
    sections.push('', baseParagraph);
  }

  return sections.join('\n');
}

function makeCleanBrief(): ContentBrief {
  return {
    schemaVersion: '1.0',
    id: '2026-12-kekerabatan-nusantara',
    clusterId: 'webtrah-kekerabatan-nusantara',
    intent: 'heritage-education',
    targets: ['webtrah-blog', 'reelcraft-episode'],
    language: 'id',
    primaryKeyword: 'istilah kekerabatan jawa buyut canggah',
    secondaryKeywords: ['urutan generasi silsilah jawa'],
    audiencePersona: 'Anggota keluarga Indonesia usia 25-55 tahun penyusun arsip Trah',
    coreThesis: 'Memahami 10 tingkat generasi silsilah Jawa mencegah kesalahan pencatatan arsip Trah.',
    scheduledDate: '2026-12-15',
    claims: [
      {
        id: 'claim-01',
        category: 'historical-cultural',
        statement: 'Urutan generasi ke atas mencakup Buyut, Canggah, Wareng, hingga Gropak Senthe.',
        sourceType: 'webtrah-internal-doc',
        sourceRef: 'webtrah:/panduan',
        verified: true,
        verifiedBy: 'garin',
        verifiedAt: '2026-12-09T00:00:00Z',
      },
    ],
    webtrahPlan: {
      category: 'panduan-silsilah',
      desiredWordCount: 1000,
      internalLinkTargets: ['/panduan', '/features'],
      includeFaq: true,
    },
    reelcraftPlans: [
      {
        episodeId: '2026-12-urutan-buyut-canggah',
        brandId: 'editorial-paper',
        archetype: 'explainer-hook',
        visualStyle: 'neo-window',
        funnelStage: 'tofu-education',
        angle: 'Cara cepat menghafal 5 tingkat generasi silsilah Jawa',
        voiceoverSource: 'human',
        ctaType: 'none',
      },
    ],
  };
}

function makeCleanWebtrahArticle(): WebtrahArticle {
  return {
    schemaVersion: '1.0',
    briefId: '2026-12-kekerabatan-nusantara',
    slug: 'istilah-kekerabatan-jawa-buyut-canggah',
    status: 'draft',
    language: 'id-ID',
    title: 'Urutan Istilah Kekerabatan Jawa: Dari Buyut hingga Gropak Senthe',
    excerpt: 'Panduan lengkap memahami 10 tingkat generasi silsilah Jawa agar arsip Trah keluarga tetap akurat.',
    category: 'panduan-silsilah',
    tags: ['silsilah-jawa', 'trah'],
    author: { name: 'Tim Editorial Webtrah', role: 'Redaksi Arsip Keluarga' },
    seo: {
      seoTitle: 'Istilah Kekerabatan Jawa: Buyut, Canggah & Wareng',
      metaDescription:
        'Pelajari urutan 10 generasi silsilah Jawa dari Buyut, Canggah, hingga Gropak Senthe beserta panduan mencatat arsip Trah keluarga dengan rapi.',
      primaryKeyword: 'istilah kekerabatan jawa buyut canggah',
      secondaryKeywords: ['urutan generasi silsilah jawa'],
      canonicalPath: '/blog/istilah-kekerabatan-jawa-buyut-canggah',
    },
    featuredImage: {
      altText: 'Diagram urutan generasi silsilah keluarga Nusantara bergaya arsip hangat',
      promptBrief: 'Warm archival botanical diagram of Nusantara family lineage on alabaster paper',
    },
    bodyMarkdown: makeLongIndonesianBody(8),
    faqItems: [
      {
        question: 'Apa beda Canggah dan Wareng dalam silsilah Jawa?',
        answer: 'Canggah adalah generasi keempat, sedangkan Wareng adalah generasi kelima.',
      },
    ],
    internalLinks: [
      {
        path: '/panduan',
        anchorText: 'Panduan Kekerabatan Nusantara Webtrah',
        reason: 'Referensi interaktif tingkat kekerabatan',
      },
      {
        path: '/features',
        anchorText: 'Kalkulator hubungan keluarga Webtrah',
        reason: 'Fitur kalkulator kekerabatan dua arah',
      },
    ],
    readingTimeMin: 6,
    claimIds: ['claim-01'],
  };
}

function makeCleanReelcraftEpisode(): ReelcraftEpisode {
  return {
    schemaVersion: '1.0',
    id: '2026-12-urutan-buyut-canggah',
    brandId: 'editorial-paper',
    archetype: 'explainer-hook',
    visualStyle: 'neo-window',
    canvas: { width: 1080, height: 1920, fps: 30 },
    provenance: {
      voiceoverSource: 'human',
      ttsProvider: null,
      visualSource: 'code-motion',
      productClaimsVerified: true,
    },
    hook: {
      durationSec: 3.0,
      kicker: 'SILSILAH NUSANTARA',
      headline: 'Jangan sampai tertukar antara Buyut dan Canggah',
      highlightWord: 'Canggah',
      sfxOnEnter: 'riser',
    },
    scenes: [
      {
        id: 'tingkat-empat',
        kind: 'concept-beat',
        durationSec: 6.0,
        cameraMove: 'push-in',
        sfxOnEnter: 'whoosh',
        payload: {
          kicker: 'GENERASI KE-4',
          title: 'Canggah berada tepat satu tingkat di atas Buyut',
          body: 'Urutan yang konsisten membuat catatan Trah keluarga tetap mudah dilacak lintas kota.',
          highlightStat: '10 Tingkat',
        },
      },
      {
        id: 'mulai-mencatat',
        kind: 'bridge-solution',
        durationSec: 6.0,
        cameraMove: 'steady-drift',
        sfxOnEnter: 'pop',
        payload: {
          problemSummary: 'Catatan lisan sering hilang saat generasi tua tiada',
          solutionLabel: 'Rapikan mulai dari 3 generasi terdekat',
          keyPoints: ['Catat tahun perkiraan', 'Pisahkan fakta dan cerita', 'Simpan arsip aman'],
        },
      },
    ],
    audio: {
      voiceoverFile: null,
      voiceoverVolume: 1.0,
      bgmFile: null,
      bgmVolume: 0.14,
      bgmDuckedVolume: 0.05,
    },
    captions: {
      source: 'inline',
      cues: [
        { startSec: 0.0, endSec: 2.0, text: 'Jangan tertukar Buyut dan Canggah' },
        { startSec: 2.0, endSec: 4.0, text: 'Canggah ada di tingkat keempat' },
      ],
    },
    affiliateOffer: {
      funnelStage: 'tofu-education',
      ctaType: 'none',
      ctaDurationSec: 3.5,
      ctaHeadline: 'Simpan panduan lengkapnya di webtrah.id/panduan',
      disclosureText: 'Konten edukasi',
      referenceProductName: 'Panduan Kekerabatan Webtrah',
    },
  };
}

describe('deterministic Quality Gate', () => {
  it('passes cleanly on a verified, high-craft Webtrah + Reelcraft cascade and is deterministic', () => {
    const input = {
      brief: makeCleanBrief(),
      webtrahArticle: makeCleanWebtrahArticle(),
      reelcraftEpisodes: [makeCleanReelcraftEpisode()],
      runId: 'qa-det-01',
      evaluatedAt: '2026-12-09T09:00:00Z',
    };

    const run1 = evaluateQualityGate(input);
    const run2 = evaluateQualityGate(input);

    expect(run1.passed).toBe(true);
    expect(run1.score).toBe(100);
    expect(run1.blockers).toEqual([]);
    expect(run1).toEqual(run2);
  });

  it('blocks unverified factual claims, em dashes, short Webtrah articles, and unverified internal blog links', () => {
    const brief = makeCleanBrief();
    brief.claims[0]!.verified = false;

    const article = makeCleanWebtrahArticle();
    article.bodyMarkdown = `## Bagian Satu\n\nDi era digital saat ini, arsip keluarga${'\u2014'}sangat singkat.\n\n## Bagian Dua\n\nHanya beberapa kalimat pendek saja.`;
    article.internalLinks = [
      {
        path: '/blog/artikel-tidak-terdaftar',
        anchorText: 'Artikel tidak ada',
        reason: 'Belum terdaftar di SQLite',
      },
    ];

    const episode = makeCleanReelcraftEpisode();
    episode.affiliateOffer.ctaType = 'link-bio';
    episode.provenance.productClaimsVerified = false;

    const report = evaluateQualityGate({
      brief,
      webtrahArticle: article,
      reelcraftEpisodes: [episode],
    });

    expect(report.passed).toBe(false);
    const blockerIds = new Set(report.blockers.map((b) => b.ruleId));
    expect(blockerIds.has('QA-BLK-002')).toBe(true);
    expect(blockerIds.has('QA-BLK-003')).toBe(true);
    expect(blockerIds.has('QA-BLK-010')).toBe(true);
  });

  it('deducts score for Indonesian/English AI-slop phrases and flags short blog body blockers', () => {
    const article = makeCleanWebtrahArticle();
    article.bodyMarkdown = [
      '## Pembuka Artikel',
      '',
      'Di era digital saat ini, pencatatan arsip keluarga menjadi game changer yang revolutionary.',
      '',
      '## Penutup Artikel',
      '',
      'Kesimpulannya, catatan yang rapi membantu keluarga besar tetap terhubung.',
    ].join('\n');

    const report = evaluateQualityGate({
      brief: makeCleanBrief(),
      webtrahArticle: article,
      reelcraftEpisodes: [makeCleanReelcraftEpisode()],
    });

    expect(report.passed).toBe(false);
    expect(report.blockers.some((b) => b.ruleId === 'QA-BLK-006')).toBe(true);
    expect(report.warnings.some((w) => w.ruleId === 'EDIT-006')).toBe(true);
    expect(report.score).toBeLessThan(80);
  });
});

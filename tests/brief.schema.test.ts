import { describe, expect, it } from 'vitest';
import {
  ContentBriefSchema,
  QualityReportSchema,
  type ContentBrief,
} from '../src/contracts/index.js';

function makeValidCascadeBrief(): ContentBrief {
  return {
    schemaVersion: '1.0',
    id: '2026-12-kekerabatan-nusantara',
    clusterId: 'webtrah-kekerabatan-nusantara',
    intent: 'heritage-education',
    targets: ['webtrah-blog', 'reelcraft-episode'],
    language: 'id',
    primaryKeyword: 'istilah kekerabatan jawa buyut canggah wareng',
    secondaryKeywords: ['urutan generasi silsilah jawa', 'arti canggah'],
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
        verifiedAt: '2026-12-08T00:00:00Z',
      },
    ],
    webtrahPlan: {
      category: 'panduan-silsilah',
      desiredWordCount: 1200,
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
        ctaType: 'link-bio',
      },
    ],
  };
}

describe('ContentBriefSchema v1.0', () => {
  it('accepts a valid 1-to-Many cascade brief', () => {
    const parsed = ContentBriefSchema.parse(makeValidCascadeBrief());
    expect(parsed.targets).toEqual(['webtrah-blog', 'reelcraft-episode']);
    expect(parsed.claims).toHaveLength(1);
  });

  it('rejects missing channel plans when channel is targeted', () => {
    const missingWebtrah = { ...makeValidCascadeBrief(), webtrahPlan: undefined };
    expect(ContentBriefSchema.safeParse(missingWebtrah).success).toBe(false);

    const missingReelcraft = { ...makeValidCascadeBrief(), reelcraftPlans: undefined };
    expect(ContentBriefSchema.safeParse(missingReelcraft).success).toBe(false);
  });

  it('rejects verified factual claims without sourceRef, verifiedBy, or with unverified-note', () => {
    const brief = makeValidCascadeBrief();
    brief.claims[0] = {
      ...brief.claims[0]!,
      sourceType: 'unverified-note',
      sourceRef: null,
      verified: true,
      verifiedBy: null,
    };
    const result = ContentBriefSchema.safeParse(brief);
    expect(result.success).toBe(false);
  });

  it('rejects duplicate cascade episode IDs and forbidden em dashes', () => {
    const dupEpisode = makeValidCascadeBrief();
    const firstPlan = dupEpisode.reelcraftPlans?.[0];
    expect(firstPlan).toBeDefined();
    dupEpisode.reelcraftPlans = [firstPlan!, firstPlan!];
    expect(ContentBriefSchema.safeParse(dupEpisode).success).toBe(false);

    const withEmDash = makeValidCascadeBrief();
    withEmDash.coreThesis = `Urutan silsilah${'\u2014'}mudah dipahami keluarga.`;
    expect(ContentBriefSchema.safeParse(withEmDash).success).toBe(false);
  });
});

describe('QualityReportSchema v1.0', () => {
  it('accepts a consistent passing report and rejects inconsistent passed flags', () => {
    const valid = {
      schemaVersion: '1.0' as const,
      runId: 'qa-20261208-01',
      briefId: '2026-12-kekerabatan-nusantara',
      contentHash: 'abcdef0123456789',
      evaluatedAt: '2026-12-08T01:00:00Z',
      passed: true,
      score: 92,
      blockers: [],
      warnings: [
        {
          ruleId: 'EDIT-003',
          severity: 'warning' as const,
          target: 'webtrah-blog' as const,
          path: 'bodyMarkdown',
          message: 'Word count is below 800 word pillar target',
        },
      ],
      metrics: {
        claimCount: 2,
        verifiedClaimCount: 2,
        webtrahWordCount: 720,
        webtrahH2Count: 4,
      },
    };

    expect(QualityReportSchema.safeParse(valid).success).toBe(true);
    expect(QualityReportSchema.safeParse({ ...valid, score: 75, passed: true }).success).toBe(false);
  });
});

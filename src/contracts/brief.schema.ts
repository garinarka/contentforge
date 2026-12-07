import { z } from 'zod';
import { findEmDashes } from './hygiene.js';
import {
  ArchetypeSchema,
  BrandIdSchema,
  CtaTypeSchema,
  EpisodeIdSchema,
  FunnelStageSchema,
  VisualStyleIdSchema,
  VoiceoverSourceSchema,
} from './reelcraft.schema.js';

export const KebabIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Identifier must be lowercase kebab-case');

export const ContentIntentSchema = z.enum([
  'heritage-education',
  'product-guide',
  'affiliate-comparison',
  'affiliate-review',
  'general-education',
]);

export const ContentTargetSchema = z.enum(['webtrah-blog', 'reelcraft-episode']);

export const ClaimCategorySchema = z.enum([
  'historical-cultural',
  'legal-privacy',
  'product-spec',
  'pricing-offer',
  'statistic',
  'editorial-opinion',
]);

export const ClaimSourceTypeSchema = z.enum([
  'official-pdp',
  'academic-reference',
  'statutory-law',
  'webtrah-internal-doc',
  'hands-on-test',
  'unverified-note',
]);

export const ClaimRecordSchema = z
  .object({
    id: KebabIdSchema,
    category: ClaimCategorySchema,
    statement: z.string().min(5).max(600),
    sourceType: ClaimSourceTypeSchema,
    sourceRef: z.string().min(1).max(500).nullable(),
    verified: z.boolean().default(false),
    verifiedBy: z.string().min(1).max(80).nullable().default(null),
    verifiedAt: z.string().datetime().nullable().default(null),
  })
  .superRefine((claim, ctx) => {
    if (!claim.verified || claim.category === 'editorial-opinion') {
      return;
    }

    if (claim.sourceType === 'unverified-note') {
      ctx.addIssue({
        code: 'custom',
        path: ['sourceType'],
        message: 'Verified claim cannot use sourceType "unverified-note"',
      });
    }
    if (!claim.sourceRef) {
      ctx.addIssue({
        code: 'custom',
        path: ['sourceRef'],
        message: 'Verified factual claim requires a non-empty sourceRef',
      });
    }
    if (!claim.verifiedBy) {
      ctx.addIssue({
        code: 'custom',
        path: ['verifiedBy'],
        message: 'Verified factual claim requires verifiedBy reviewer handle',
      });
    }
  });

export const WebtrahPlanSchema = z.object({
  category: KebabIdSchema,
  desiredWordCount: z.number().int().min(450).max(5000).default(1200),
  internalLinkTargets: z.array(z.string().startsWith('/')).max(10).default([]),
  includeFaq: z.boolean().default(false),
});

export const ReelcraftPlanSchema = z.object({
  episodeId: EpisodeIdSchema,
  brandId: BrandIdSchema,
  archetype: ArchetypeSchema,
  visualStyle: VisualStyleIdSchema.default('neo-window'),
  funnelStage: FunnelStageSchema,
  angle: z.string().min(5).max(240),
  voiceoverSource: VoiceoverSourceSchema.default('human'),
  ctaType: CtaTypeSchema,
});

const CLAIM_REQUIRED_INTENTS = new Set<z.infer<typeof ContentIntentSchema>>([
  'heritage-education',
  'product-guide',
  'affiliate-comparison',
  'affiliate-review',
]);

export const ContentBriefSchema = z
  .object({
    schemaVersion: z.literal('1.0'),
    id: KebabIdSchema,
    clusterId: KebabIdSchema,
    intent: ContentIntentSchema,
    targets: z.array(ContentTargetSchema).min(1).max(2),
    language: z.enum(['id', 'en']).default('id'),
    primaryKeyword: z.string().min(3).max(120),
    secondaryKeywords: z.array(z.string().min(2).max(120)).max(12).default([]),
    audiencePersona: z.string().min(5).max(240),
    coreThesis: z.string().min(10).max(400),
    scheduledDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'scheduledDate must use YYYY-MM-DD format')
      .nullable()
      .optional(),
    claims: z.array(ClaimRecordSchema).default([]),
    webtrahPlan: WebtrahPlanSchema.optional(),
    reelcraftPlans: z.array(ReelcraftPlanSchema).min(1).max(5).optional(),
  })
  .superRefine((brief, ctx) => {
    const uniqueTargets = new Set(brief.targets);
    if (uniqueTargets.size !== brief.targets.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['targets'],
        message: 'Targets list must not contain duplicates',
      });
    }

    if (uniqueTargets.has('webtrah-blog') && !brief.webtrahPlan) {
      ctx.addIssue({
        code: 'custom',
        path: ['webtrahPlan'],
        message: 'webtrahPlan is required when "webtrah-blog" is targeted',
      });
    }

    if (uniqueTargets.has('reelcraft-episode') && (!brief.reelcraftPlans || brief.reelcraftPlans.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['reelcraftPlans'],
        message: 'reelcraftPlans is required when "reelcraft-episode" is targeted',
      });
    }

    if (brief.reelcraftPlans) {
      const seenEpisodeIds = new Set<string>();
      for (let i = 0; i < brief.reelcraftPlans.length; i += 1) {
        const plan = brief.reelcraftPlans[i];
        if (!plan) {
          continue;
        }
        if (seenEpisodeIds.has(plan.episodeId)) {
          ctx.addIssue({
            code: 'custom',
            path: ['reelcraftPlans', i, 'episodeId'],
            message: `Duplicate cascade episodeId "${plan.episodeId}"`,
          });
        }
        seenEpisodeIds.add(plan.episodeId);
      }
    }

    if (CLAIM_REQUIRED_INTENTS.has(brief.intent) && brief.claims.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['claims'],
        message: `At least one claim record is required for intent "${brief.intent}"`,
      });
    }

    const seenClaimIds = new Set<string>();
    for (let i = 0; i < brief.claims.length; i += 1) {
      const claim = brief.claims[i];
      if (!claim) {
        continue;
      }
      if (seenClaimIds.has(claim.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['claims', i, 'id'],
          message: `Duplicate claim id "${claim.id}"`,
        });
      }
      seenClaimIds.add(claim.id);
    }

    for (const hitPath of findEmDashes(brief)) {
      ctx.addIssue({
        code: 'custom',
        path: ['brief'],
        message: `Em dash character is forbidden at ${hitPath}`,
      });
    }
  });

export type ContentIntent = z.infer<typeof ContentIntentSchema>;
export type ClaimRecord = z.infer<typeof ClaimRecordSchema>;
export type WebtrahPlan = z.infer<typeof WebtrahPlanSchema>;
export type ReelcraftPlan = z.infer<typeof ReelcraftPlanSchema>;
export type ContentBrief = z.infer<typeof ContentBriefSchema>;

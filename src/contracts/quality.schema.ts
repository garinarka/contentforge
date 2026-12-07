import { z } from 'zod';
import { findEmDashes } from './hygiene.js';

export const QUALITY_PASS_SCORE_MIN = 80;

export const QualityFindingSchema = z.object({
  ruleId: z.string().min(1).max(40),
  severity: z.enum(['blocker', 'warning']),
  target: z.enum(['brief', 'webtrah-blog', 'reelcraft-episode']),
  path: z.string().min(1).max(200),
  message: z.string().min(1).max(400),
});

export const QualityMetricsSchema = z.object({
  claimCount: z.number().int().min(0),
  verifiedClaimCount: z.number().int().min(0),
  webtrahWordCount: z.number().int().min(0).optional(),
  webtrahH2Count: z.number().int().min(0).optional(),
  reelcraftEpisodeCount: z.number().int().min(0).optional(),
  cannibalizationMaxOverlap: z.number().min(0).max(1).optional(),
});

export const QualityReportSchema = z
  .object({
    schemaVersion: z.literal('1.0'),
    runId: z.string().min(1).max(80),
    briefId: z.string().min(1).max(120),
    contentHash: z.string().min(8).max(128),
    evaluatedAt: z.string().datetime(),
    passed: z.boolean(),
    score: z.number().int().min(0).max(100),
    blockers: z.array(QualityFindingSchema),
    warnings: z.array(QualityFindingSchema),
    metrics: QualityMetricsSchema,
  })
  .superRefine((report, ctx) => {
    const expectedPassed = report.blockers.length === 0 && report.score >= QUALITY_PASS_SCORE_MIN;
    if (report.passed !== expectedPassed) {
      ctx.addIssue({
        code: 'custom',
        path: ['passed'],
        message: `passed must be ${String(expectedPassed)} when blockers=${report.blockers.length} and score=${report.score}`,
      });
    }

    for (let i = 0; i < report.blockers.length; i += 1) {
      if (report.blockers[i]?.severity !== 'blocker') {
        ctx.addIssue({
          code: 'custom',
          path: ['blockers', i, 'severity'],
          message: 'Entries in blockers must have severity "blocker"',
        });
      }
    }

    for (let i = 0; i < report.warnings.length; i += 1) {
      if (report.warnings[i]?.severity !== 'warning') {
        ctx.addIssue({
          code: 'custom',
          path: ['warnings', i, 'severity'],
          message: 'Entries in warnings must have severity "warning"',
        });
      }
    }

    for (const hitPath of findEmDashes(report)) {
      ctx.addIssue({
        code: 'custom',
        path: ['report'],
        message: `Em dash character is forbidden at ${hitPath}`,
      });
    }
  });

export type QualityFinding = z.infer<typeof QualityFindingSchema>;
export type QualityMetrics = z.infer<typeof QualityMetricsSchema>;
export type QualityReport = z.infer<typeof QualityReportSchema>;

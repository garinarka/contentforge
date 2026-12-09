import { describe, expect, it } from 'vitest';
import {
  ClusterRepository,
  ContentRepository,
  LifecycleError,
  approveBrief,
  assertApprovedForExport,
  computeContentHash,
  listExportsByBriefId,
  markPublished,
  openDatabase,
  recordExport,
  recordQaRun,
  rejectBrief,
  runMigrations,
  syncContentHash,
  transitionStatus,
} from '../src/state/index.js';
import type { QualityReport } from '../src/contracts/index.js';

function seedDraftBrief(db: ReturnType<typeof openDatabase>, contentHash: string): void {
  const clusterRepo = new ClusterRepository(db);
  const contentRepo = new ContentRepository(db);

  clusterRepo.upsertCluster({
    id: 'webtrah-kekerabatan',
    product: 'shared',
    name: 'Kekerabatan Nusantara',
    pillarKeyword: 'istilah kekerabatan jawa',
    description: 'Panduan generasi silsilah Nusantara',
  });

  contentRepo.upsertContentItem({
    id: '2026-12-kekerabatan-jawa',
    clusterId: 'webtrah-kekerabatan',
    intent: 'heritage-education',
    targets: ['webtrah-blog', 'reelcraft-episode'],
    primaryKeyword: 'istilah kekerabatan jawa buyut canggah',
    status: 'DRAFTED',
    contentHash,
    briefPath: 'workspace/briefs/2026-12-kekerabatan-jawa/brief.json',
  });
}

function makePassingReport(briefId: string, contentHash: string, runId = 'qa-01'): QualityReport {
  return {
    schemaVersion: '1.0',
    runId,
    briefId,
    contentHash,
    evaluatedAt: '2026-12-09T08:00:00Z',
    passed: true,
    score: 95,
    blockers: [],
    warnings: [],
    metrics: { claimCount: 1, verifiedClaimCount: 1 },
  };
}

describe('lifecycle state machine and approval gate', () => {
  it('computes deterministic SHA-256 content hashes regardless of object key order', () => {
    const h1 = computeContentHash({ b: 2, a: { y: 1, x: 2 } });
    const h2 = computeContentHash({ a: { x: 2, y: 1 }, b: 2 });
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });

  it('enforces QA_PASSED -> APPROVED -> EXPORTED -> PUBLISHED and blocks invalid jumps', () => {
    const db = openDatabase();
    try {
      runMigrations(db);
      const hash = computeContentHash({ revision: 1 });
      seedDraftBrief(db, hash);

      expect(() =>
        approveBrief(db, { briefId: '2026-12-kekerabatan-jawa', reviewer: 'garin' }),
      ).toThrow(LifecycleError);
      expect(() =>
        assertApprovedForExport(db, '2026-12-kekerabatan-jawa', hash),
      ).toThrow(LifecycleError);

      recordQaRun(db, makePassingReport('2026-12-kekerabatan-jawa', hash));
      const approval = approveBrief(db, {
        briefId: '2026-12-kekerabatan-jawa',
        reviewer: 'garin',
        notes: 'Fakta silsilah diverifikasi',
      });
      expect(approval.decision).toBe('approved');
      expect(assertApprovedForExport(db, '2026-12-kekerabatan-jawa', hash).id).toBe(approval.id);

      recordExport(db, {
        briefId: '2026-12-kekerabatan-jawa',
        approvalId: approval.id,
        target: 'webtrah-bundle',
        destination: 'out/webtrah/istilah-kekerabatan-jawa',
        idempotencyKey: 'cf-test-key',
        dryRun: false,
        outcome: 'success',
      });

      const repo = new ContentRepository(db);
      expect(repo.getContentItemById('2026-12-kekerabatan-jawa')?.status).toBe('EXPORTED');
      expect(listExportsByBriefId(db, '2026-12-kekerabatan-jawa')).toHaveLength(1);

      markPublished(
        db,
        '2026-12-kekerabatan-jawa',
        'https://webtrah.id/blog/istilah-kekerabatan-jawa',
      );
      expect(repo.getContentItemById('2026-12-kekerabatan-jawa')?.status).toBe('PUBLISHED');
      expect(() => transitionStatus(db, '2026-12-kekerabatan-jawa', 'IDEA')).toThrow(LifecycleError);
    } finally {
      db.close();
    }
  });

  it('invalidates stale approval when content hash changes and supports rejection workflow', () => {
    const db = openDatabase();
    try {
      runMigrations(db);
      const hashV1 = computeContentHash({ revision: 1 });
      const hashV2 = computeContentHash({ revision: 2 });
      seedDraftBrief(db, hashV1);

      recordQaRun(db, makePassingReport('2026-12-kekerabatan-jawa', hashV1, 'qa-v1'));
      approveBrief(db, { briefId: '2026-12-kekerabatan-jawa', reviewer: 'garin' });

      const sync = syncContentHash(db, '2026-12-kekerabatan-jawa', hashV2);
      expect(sync.invalidated).toBe(true);
      expect(sync.status).toBe('DRAFTED');
      expect(() => assertApprovedForExport(db, '2026-12-kekerabatan-jawa', hashV2)).toThrow(
        LifecycleError,
      );

      recordQaRun(db, makePassingReport('2026-12-kekerabatan-jawa', hashV2, 'qa-v2'));
      const rejection = rejectBrief(db, {
        briefId: '2026-12-kekerabatan-jawa',
        reviewer: 'garin',
        notes: 'Perbaiki subjudul bagian kedua',
      });
      expect(rejection.decision).toBe('rejected');
      const repo = new ContentRepository(db);
      expect(repo.getContentItemById('2026-12-kekerabatan-jawa')?.status).toBe('DRAFTED');
    } finally {
      db.close();
    }
  });
});

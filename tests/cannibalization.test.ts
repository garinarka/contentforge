import { describe, expect, it } from 'vitest';
import {
  ClusterRepository,
  ContentRepository,
  checkCannibalization,
  computeJaccardSimilarity,
  openDatabase,
  runMigrations,
  tokenizeKeyword,
} from '../src/state/index.js';

describe('keyword cannibalization and duplicate guard', () => {
  it('blocks exact slug and exact normalized keyword collisions and warns on >= 0.60 Jaccard overlap', () => {
    const db = openDatabase();
    try {
      runMigrations(db);
      const clusterRepo = new ClusterRepository(db);
      const contentRepo = new ContentRepository(db);

      clusterRepo.upsertCluster({
        id: 'webtrah-kekerabatan',
        product: 'webtrah',
        name: 'Kekerabatan Jawa',
        pillarKeyword: 'istilah kekerabatan jawa',
        description: 'Cluster kekerabatan',
      });

      contentRepo.upsertContentItem({
        id: '2026-12-istilah-buyut-canggah',
        clusterId: 'webtrah-kekerabatan',
        intent: 'heritage-education',
        targets: ['webtrah-blog'],
        primaryKeyword: 'istilah kekerabatan jawa buyut canggah wareng',
        status: 'APPROVED',
        contentHash: 'hash-1',
        briefPath: 'workspace/briefs/2026-12-istilah-buyut-canggah/brief.json',
      });

      contentRepo.upsertContentItem({
        id: '2026-11-archived-item',
        clusterId: 'webtrah-kekerabatan',
        intent: 'heritage-education',
        targets: ['webtrah-blog'],
        primaryKeyword: 'arsip keluarga jawa kuno',
        status: 'ARCHIVED',
        contentHash: 'hash-archived',
        briefPath: 'workspace/briefs/2026-11-archived-item/brief.json',
      });

      const exactSlug = checkCannibalization(db, {
        slug: '2026-12-istilah-buyut-canggah',
        primaryKeyword: 'topik sangat berbeda sama sekali',
        targets: ['webtrah-blog'],
      });
      expect(exactSlug.blockers[0]?.reason).toBe('exact-slug');

      const exactKeyword = checkCannibalization(db, {
        slug: '2026-12-post-baru',
        primaryKeyword: 'Istilah Kekerabatan Jawa: Buyut Canggah Wareng!',
        targets: ['webtrah-blog'],
      });
      expect(exactKeyword.blockers[0]?.reason).toBe('exact-keyword');

      const highOverlap = checkCannibalization(db, {
        slug: '2026-12-urutan-buyut-canggah',
        primaryKeyword: 'istilah kekerabatan jawa buyut canggah',
        targets: ['webtrah-blog'],
      });
      expect(highOverlap.blockers).toHaveLength(0);
      expect(highOverlap.warnings).toHaveLength(1);
      expect(highOverlap.warnings[0]?.similarity).toBeGreaterThanOrEqual(0.6);

      const differentChannel = checkCannibalization(db, {
        slug: '2026-12-video-only',
        primaryKeyword: 'istilah kekerabatan jawa buyut canggah wareng',
        targets: ['reelcraft-episode'],
      });
      expect(differentChannel.blockers).toHaveLength(0);
      expect(differentChannel.warnings).toHaveLength(0);

      const archivedKeyword = checkCannibalization(db, {
        slug: '2026-12-arsip-baru',
        primaryKeyword: 'arsip keluarga jawa kuno',
        targets: ['webtrah-blog'],
      });
      expect(archivedKeyword.blockers).toHaveLength(0);
    } finally {
      db.close();
    }
  });

  it('ignores stopwords when computing Jaccard similarity', () => {
    const a = tokenizeKeyword('cara mencatat silsilah keluarga di rumah');
    const b = tokenizeKeyword('mencatat silsilah keluarga untuk rumah');
    expect(computeJaccardSimilarity(a, b)).toBe(1);
  });
});

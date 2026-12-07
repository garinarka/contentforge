import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ClusterRepository,
  ContentRepository,
  getAppliedMigrationVersions,
  openDatabase,
  runMigrations,
} from '../src/state/index.js';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('SQLite WAL store and migrations', () => {
  it('enables WAL mode on file-backed databases and runs migrations idempotently', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-db-'));
    tempDirs.push(dir);
    const dbPath = path.join(dir, 'nested', 'contentforge.sqlite');

    const db = openDatabase({ dbPath });
    try {
      const modeRow = db.prepare('PRAGMA journal_mode;').get() as { journal_mode: string };
      expect(modeRow.journal_mode.toLowerCase()).toBe('wal');

      const firstRun = runMigrations(db);
      const secondRun = runMigrations(db);

      expect(firstRun).toEqual([1]);
      expect(secondRun).toEqual([]);
      expect(getAppliedMigrationVersions(db)).toEqual([1]);
    } finally {
      db.close();
    }
  });

  it('enforces foreign key constraints across topic clusters and content items', () => {
    const db = openDatabase();
    try {
      runMigrations(db);
      const contentRepo = new ContentRepository(db);

      expect(() =>
        contentRepo.upsertContentItem({
          id: '2026-12-orphan-brief',
          clusterId: 'missing-cluster',
          intent: 'heritage-education',
          targets: ['webtrah-blog'],
          primaryKeyword: 'silsilah keluarga',
          status: 'IDEA',
          contentHash: 'abc12345',
          briefPath: 'workspace/briefs/2026-12-orphan-brief/brief.json',
        }),
      ).toThrow();
    } finally {
      db.close();
    }
  });

  it('supports cluster, content item, claim ledger, and cascade projection CRUD', () => {
    const db = openDatabase();
    try {
      runMigrations(db);
      const clusterRepo = new ClusterRepository(db);
      const contentRepo = new ContentRepository(db);

      const cluster = clusterRepo.upsertCluster({
        id: 'webtrah-kekerabatan',
        product: 'shared',
        name: 'Kekerabatan Nusantara',
        pillarKeyword: 'Istilah Kekerabatan Jawa!',
        description: 'Panduan generasi silsilah dan pencatatan Trah',
      });
      expect(cluster.normalizedPillar).toBe('istilah kekerabatan jawa');
      expect(clusterRepo.findByNormalizedPillar('istilah kekerabatan jawa')).toHaveLength(1);

      const item = contentRepo.upsertContentItem({
        id: '2026-12-kekerabatan-nusantara',
        clusterId: cluster.id,
        intent: 'heritage-education',
        targets: ['webtrah-blog', 'reelcraft-episode'],
        primaryKeyword: 'Istilah Kekerabatan Jawa: Buyut Canggah',
        status: 'BRIEFED',
        contentHash: 'deadbeef12345678',
        scheduledDate: '2026-12-15',
        briefPath: 'workspace/briefs/2026-12-kekerabatan-nusantara/brief.json',
      });

      expect(item.normalizedKeyword).toBe('istilah kekerabatan jawa buyut canggah');
      expect(item.targets).toEqual(['webtrah-blog', 'reelcraft-episode']);

      contentRepo.replaceClaims(item.id, [
        {
          id: 'claim-01',
          category: 'historical-cultural',
          statement: 'Urutan generasi ke atas dimulai dari Bapak/Ibu, Simbah, Buyut, Canggah, Wareng.',
          sourceType: 'webtrah-internal-doc',
          sourceRef: 'webtrah:/panduan',
          verified: true,
          verifiedBy: 'garin',
          verifiedAt: '2026-12-08T00:00:00Z',
        },
      ]);

      const claims = contentRepo.getClaimsByBriefId(item.id);
      expect(claims).toHaveLength(1);
      expect(claims[0]?.verified).toBe(true);

      contentRepo.upsertProjection({
        id: 'proj-webtrah-01',
        briefId: item.id,
        target: 'webtrah-blog',
        projectionSlug: 'istilah-kekerabatan-jawa-buyut-canggah',
        artifactPath: 'projections/webtrah-article.json',
      });
      contentRepo.upsertProjection({
        id: 'proj-reelcraft-01',
        briefId: item.id,
        target: 'reelcraft-episode',
        projectionSlug: '2026-12-urutan-buyut-canggah',
        angle: 'Cara cepat menghafal 5 generasi pertama silsilah Jawa',
        artifactPath: 'projections/reelcraft/2026-12-urutan-buyut-canggah.json',
      });

      const projections = contentRepo.listProjectionsByBriefId(item.id);
      expect(projections).toHaveLength(2);
      expect(contentRepo.listContentItems({ clusterId: cluster.id, status: 'BRIEFED' })).toHaveLength(1);
    } finally {
      db.close();
    }
  });
});

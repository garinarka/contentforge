import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from './db.js';

export interface Migration {
  readonly version: number;
  readonly name: string;
  readonly sql: string;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: '001_initial',
    sql: `
      CREATE TABLE IF NOT EXISTS topic_clusters (
        id TEXT PRIMARY KEY,
        product TEXT NOT NULL CHECK (product IN ('webtrah', 'reelcraft', 'shared')),
        name TEXT NOT NULL,
        pillar_keyword TEXT NOT NULL,
        normalized_pillar TEXT NOT NULL,
        description TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_topic_clusters_normalized_pillar
        ON topic_clusters(normalized_pillar);

      CREATE TABLE IF NOT EXISTS content_items (
        id TEXT PRIMARY KEY,
        cluster_id TEXT NOT NULL REFERENCES topic_clusters(id),
        intent TEXT NOT NULL,
        targets_json TEXT NOT NULL,
        primary_keyword TEXT NOT NULL,
        normalized_keyword TEXT NOT NULL,
        status TEXT NOT NULL,
        content_hash TEXT NOT NULL,
        scheduled_date TEXT,
        live_url TEXT,
        brief_path TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_content_items_cluster
        ON content_items(cluster_id);

      CREATE INDEX IF NOT EXISTS idx_content_items_normalized_keyword
        ON content_items(normalized_keyword);

      CREATE INDEX IF NOT EXISTS idx_content_items_status
        ON content_items(status);

      CREATE TABLE IF NOT EXISTS cascade_projections (
        id TEXT PRIMARY KEY,
        brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
        target TEXT NOT NULL CHECK (target IN ('webtrah-blog', 'reelcraft-episode')),
        projection_slug TEXT NOT NULL,
        angle TEXT,
        artifact_path TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(target, projection_slug)
      );

      CREATE INDEX IF NOT EXISTS idx_cascade_projections_brief
        ON cascade_projections(brief_id);

      CREATE TABLE IF NOT EXISTS claims (
        id TEXT NOT NULL,
        brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
        category TEXT NOT NULL,
        statement TEXT NOT NULL,
        source_type TEXT NOT NULL,
        source_ref TEXT,
        verified INTEGER NOT NULL DEFAULT 0 CHECK (verified IN (0, 1)),
        verified_by TEXT,
        verified_at TEXT,
        PRIMARY KEY (brief_id, id)
      );

      CREATE TABLE IF NOT EXISTS qa_runs (
        id TEXT PRIMARY KEY,
        brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
        content_hash TEXT NOT NULL,
        passed INTEGER NOT NULL CHECK (passed IN (0, 1)),
        score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
        report_json TEXT NOT NULL,
        evaluated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_qa_runs_brief
        ON qa_runs(brief_id, evaluated_at DESC);

      CREATE TABLE IF NOT EXISTS approvals (
        id TEXT PRIMARY KEY,
        brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
        qa_run_id TEXT NOT NULL REFERENCES qa_runs(id),
        content_hash TEXT NOT NULL,
        decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected')),
        reviewer TEXT NOT NULL,
        notes TEXT,
        decided_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_approvals_brief
        ON approvals(brief_id, decided_at DESC);

      CREATE TABLE IF NOT EXISTS exports (
        id TEXT PRIMARY KEY,
        brief_id TEXT NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
        approval_id TEXT REFERENCES approvals(id),
        target TEXT NOT NULL CHECK (
          target IN ('webtrah-bundle', 'webtrah-draft-api', 'reelcraft-bundle', 'reelcraft-workspace')
        ),
        destination TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        dry_run INTEGER NOT NULL CHECK (dry_run IN (0, 1)),
        outcome TEXT NOT NULL,
        details_json TEXT,
        exported_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_exports_brief
        ON exports(brief_id, exported_at DESC);
    `,
  },
];

export function runMigrations(db: DatabaseSync): number[] {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db
    .prepare('SELECT version FROM schema_migrations ORDER BY version ASC')
    .all() as Array<{ version: number }>;
  const applied = new Set(appliedRows.map((row) => row.version));
  const newlyApplied: number[] = [];

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) {
      continue;
    }

    runInTransaction(db, () => {
      db.exec(migration.sql);
      db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)').run(
        migration.version,
        new Date().toISOString(),
      );
    });

    newlyApplied.push(migration.version);
  }

  return newlyApplied;
}

export function getAppliedMigrationVersions(db: DatabaseSync): number[] {
  const rows = db
    .prepare('SELECT version FROM schema_migrations ORDER BY version ASC')
    .all() as Array<{ version: number }>;
  return rows.map((row) => row.version);
}

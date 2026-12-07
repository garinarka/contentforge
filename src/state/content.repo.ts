import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from './db.js';

export type ContentTarget = 'webtrah-blog' | 'reelcraft-episode';

export type LifecycleStatus =
  | 'IDEA'
  | 'RESEARCHED'
  | 'BRIEFED'
  | 'DRAFTED'
  | 'QA_PASSED'
  | 'APPROVED'
  | 'EXPORTED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'ARCHIVED';

export interface ContentItemRecord {
  id: string;
  clusterId: string;
  intent: string;
  targets: ContentTarget[];
  primaryKeyword: string;
  normalizedKeyword: string;
  status: LifecycleStatus;
  contentHash: string;
  scheduledDate: string | null;
  liveUrl: string | null;
  briefPath: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertContentItemInput {
  id: string;
  clusterId: string;
  intent: string;
  targets: ContentTarget[];
  primaryKeyword: string;
  status: LifecycleStatus;
  contentHash: string;
  scheduledDate?: string | null;
  liveUrl?: string | null;
  briefPath: string;
  now?: string;
}

export interface StoredClaimRecord {
  id: string;
  briefId: string;
  category: string;
  statement: string;
  sourceType: string;
  sourceRef: string | null;
  verified: boolean;
  verifiedBy: string | null;
  verifiedAt: string | null;
}

export interface UpsertProjectionInput {
  id: string;
  briefId: string;
  target: ContentTarget;
  projectionSlug: string;
  angle?: string | null;
  artifactPath: string;
  now?: string;
}

export interface CascadeProjectionRecord {
  id: string;
  briefId: string;
  target: ContentTarget;
  projectionSlug: string;
  angle: string | null;
  artifactPath: string;
  updatedAt: string;
}

interface RawContentItemRow {
  id: string;
  cluster_id: string;
  intent: string;
  targets_json: string;
  primary_keyword: string;
  normalized_keyword: string;
  status: LifecycleStatus;
  content_hash: string;
  scheduled_date: string | null;
  live_url: string | null;
  brief_path: string;
  created_at: string;
  updated_at: string;
}

interface RawClaimRow {
  id: string;
  brief_id: string;
  category: string;
  statement: string;
  source_type: string;
  source_ref: string | null;
  verified: number;
  verified_by: string | null;
  verified_at: string | null;
}

interface RawProjectionRow {
  id: string;
  brief_id: string;
  target: ContentTarget;
  projection_slug: string;
  angle: string | null;
  artifact_path: string;
  updated_at: string;
}

function normalizeKeyword(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapContentItem(row: RawContentItemRow): ContentItemRecord {
  return {
    id: row.id,
    clusterId: row.cluster_id,
    intent: row.intent,
    targets: JSON.parse(row.targets_json) as ContentTarget[],
    primaryKeyword: row.primary_keyword,
    normalizedKeyword: row.normalized_keyword,
    status: row.status,
    contentHash: row.content_hash,
    scheduledDate: row.scheduled_date,
    liveUrl: row.live_url,
    briefPath: row.brief_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapClaim(row: RawClaimRow): StoredClaimRecord {
  return {
    id: row.id,
    briefId: row.brief_id,
    category: row.category,
    statement: row.statement,
    sourceType: row.source_type,
    sourceRef: row.source_ref,
    verified: row.verified === 1,
    verifiedBy: row.verified_by,
    verifiedAt: row.verified_at,
  };
}

function mapProjection(row: RawProjectionRow): CascadeProjectionRecord {
  return {
    id: row.id,
    briefId: row.brief_id,
    target: row.target,
    projectionSlug: row.projection_slug,
    angle: row.angle,
    artifactPath: row.artifact_path,
    updatedAt: row.updated_at,
  };
}

export class ContentRepository {
  constructor(private readonly db: DatabaseSync) {}

  upsertContentItem(input: UpsertContentItemInput): ContentItemRecord {
    const now = input.now ?? new Date().toISOString();
    const normalized = normalizeKeyword(input.primaryKeyword);

    this.db
      .prepare(
        `
        INSERT INTO content_items (
          id, cluster_id, intent, targets_json, primary_keyword, normalized_keyword,
          status, content_hash, scheduled_date, live_url, brief_path, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          cluster_id = excluded.cluster_id,
          intent = excluded.intent,
          targets_json = excluded.targets_json,
          primary_keyword = excluded.primary_keyword,
          normalized_keyword = excluded.normalized_keyword,
          status = excluded.status,
          content_hash = excluded.content_hash,
          scheduled_date = excluded.scheduled_date,
          live_url = excluded.live_url,
          brief_path = excluded.brief_path,
          updated_at = excluded.updated_at
        `,
      )
      .run(
        input.id,
        input.clusterId,
        input.intent,
        JSON.stringify(input.targets),
        input.primaryKeyword,
        normalized,
        input.status,
        input.contentHash,
        input.scheduledDate ?? null,
        input.liveUrl ?? null,
        input.briefPath,
        now,
        now,
      );

    const record = this.getContentItemById(input.id);
    if (!record) {
      throw new Error(`Failed to read back upserted content item: ${input.id}`);
    }
    return record;
  }

  getContentItemById(id: string): ContentItemRecord | null {
    const row = this.db
      .prepare('SELECT * FROM content_items WHERE id = ?')
      .get(id) as RawContentItemRow | undefined;
    return row ? mapContentItem(row) : null;
  }

  listContentItems(filter?: { clusterId?: string; status?: LifecycleStatus }): ContentItemRecord[] {
    if (filter?.clusterId && filter?.status) {
      const rows = this.db
        .prepare(
          'SELECT * FROM content_items WHERE cluster_id = ? AND status = ? ORDER BY created_at ASC',
        )
        .all(filter.clusterId, filter.status) as unknown as RawContentItemRow[];
      return rows.map(mapContentItem);
    }

    if (filter?.clusterId) {
      const rows = this.db
        .prepare('SELECT * FROM content_items WHERE cluster_id = ? ORDER BY created_at ASC')
        .all(filter.clusterId) as unknown as RawContentItemRow[];
      return rows.map(mapContentItem);
    }

    if (filter?.status) {
      const rows = this.db
        .prepare('SELECT * FROM content_items WHERE status = ? ORDER BY created_at ASC')
        .all(filter.status) as unknown as RawContentItemRow[];
      return rows.map(mapContentItem);
    }

    const rows = this.db
      .prepare('SELECT * FROM content_items ORDER BY created_at ASC')
      .all() as unknown as RawContentItemRow[];
    return rows.map(mapContentItem);
  }

  replaceClaims(briefId: string, claims: readonly Omit<StoredClaimRecord, 'briefId'>[]): void {
    runInTransaction(this.db, () => {
      this.db.prepare('DELETE FROM claims WHERE brief_id = ?').run(briefId);
      const insert = this.db.prepare(
        `
        INSERT INTO claims (
          id, brief_id, category, statement, source_type, source_ref,
          verified, verified_by, verified_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      );

      for (const claim of claims) {
        insert.run(
          claim.id,
          briefId,
          claim.category,
          claim.statement,
          claim.sourceType,
          claim.sourceRef,
          claim.verified ? 1 : 0,
          claim.verifiedBy,
          claim.verifiedAt,
        );
      }
    });
  }

  getClaimsByBriefId(briefId: string): StoredClaimRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM claims WHERE brief_id = ? ORDER BY id ASC')
      .all(briefId) as unknown as RawClaimRow[];
    return rows.map(mapClaim);
  }

  upsertProjection(input: UpsertProjectionInput): CascadeProjectionRecord {
    const now = input.now ?? new Date().toISOString();

    this.db
      .prepare(
        `
        INSERT INTO cascade_projections (
          id, brief_id, target, projection_slug, angle, artifact_path, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          brief_id = excluded.brief_id,
          target = excluded.target,
          projection_slug = excluded.projection_slug,
          angle = excluded.angle,
          artifact_path = excluded.artifact_path,
          updated_at = excluded.updated_at
        `,
      )
      .run(
        input.id,
        input.briefId,
        input.target,
        input.projectionSlug,
        input.angle ?? null,
        input.artifactPath,
        now,
      );

    const row = this.db
      .prepare('SELECT * FROM cascade_projections WHERE id = ?')
      .get(input.id) as RawProjectionRow | undefined;
    if (!row) {
      throw new Error(`Failed to read back upserted projection: ${input.id}`);
    }
    return mapProjection(row);
  }

  listProjectionsByBriefId(briefId: string): CascadeProjectionRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM cascade_projections WHERE brief_id = ? ORDER BY target ASC, projection_slug ASC')
      .all(briefId) as unknown as RawProjectionRow[];
    return rows.map(mapProjection);
  }
}

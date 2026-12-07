import type { DatabaseSync } from 'node:sqlite';

export type ClusterProduct = 'webtrah' | 'reelcraft' | 'shared';

export interface TopicClusterRecord {
  id: string;
  product: ClusterProduct;
  name: string;
  pillarKeyword: string;
  normalizedPillar: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertClusterInput {
  id: string;
  product: ClusterProduct;
  name: string;
  pillarKeyword: string;
  description: string;
  now?: string;
}

interface RawClusterRow {
  id: string;
  product: ClusterProduct;
  name: string;
  pillar_keyword: string;
  normalized_pillar: string;
  description: string;
  created_at: string;
  updated_at: string;
}

function normalizePhrase(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapClusterRow(row: RawClusterRow): TopicClusterRecord {
  return {
    id: row.id,
    product: row.product,
    name: row.name,
    pillarKeyword: row.pillar_keyword,
    normalizedPillar: row.normalized_pillar,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ClusterRepository {
  constructor(private readonly db: DatabaseSync) {}

  upsertCluster(input: UpsertClusterInput): TopicClusterRecord {
    const now = input.now ?? new Date().toISOString();
    const normalizedPillar = normalizePhrase(input.pillarKeyword);

    this.db
      .prepare(
        `
        INSERT INTO topic_clusters (
          id, product, name, pillar_keyword, normalized_pillar, description, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          product = excluded.product,
          name = excluded.name,
          pillar_keyword = excluded.pillar_keyword,
          normalized_pillar = excluded.normalized_pillar,
          description = excluded.description,
          updated_at = excluded.updated_at
        `,
      )
      .run(
        input.id,
        input.product,
        input.name,
        input.pillarKeyword,
        normalizedPillar,
        input.description,
        now,
        now,
      );

    const record = this.getClusterById(input.id);
    if (!record) {
      throw new Error(`Failed to read back upserted topic cluster: ${input.id}`);
    }
    return record;
  }

  getClusterById(id: string): TopicClusterRecord | null {
    const row = this.db
      .prepare('SELECT * FROM topic_clusters WHERE id = ?')
      .get(id) as RawClusterRow | undefined;
    return row ? mapClusterRow(row) : null;
  }

  listClusters(product?: ClusterProduct): TopicClusterRecord[] {
    const rows = product
      ? (this.db
          .prepare('SELECT * FROM topic_clusters WHERE product = ? ORDER BY id ASC')
          .all(product) as unknown as RawClusterRow[])
      : (this.db
          .prepare('SELECT * FROM topic_clusters ORDER BY id ASC')
          .all() as unknown as RawClusterRow[]);

    return rows.map(mapClusterRow);
  }

  findByNormalizedPillar(keyword: string): TopicClusterRecord[] {
    const normalized = normalizePhrase(keyword);
    const rows = this.db
      .prepare('SELECT * FROM topic_clusters WHERE normalized_pillar = ? ORDER BY id ASC')
      .all(normalized) as unknown as RawClusterRow[];
    return rows.map(mapClusterRow);
  }
}

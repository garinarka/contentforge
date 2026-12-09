import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { QualityReport } from '../contracts/index.js';
import type { LifecycleStatus } from './content.repo.js';
import { ContentRepository } from './content.repo.js';
import { runInTransaction } from './db.js';

export class LifecycleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LifecycleError';
  }
}

export const ALLOWED_TRANSITIONS: Readonly<Record<LifecycleStatus, ReadonlySet<LifecycleStatus>>> = {
  IDEA: new Set(['RESEARCHED', 'BRIEFED', 'ARCHIVED']),
  RESEARCHED: new Set(['BRIEFED', 'ARCHIVED']),
  BRIEFED: new Set(['DRAFTED', 'ARCHIVED']),
  DRAFTED: new Set(['QA_PASSED', 'DRAFTED', 'REJECTED', 'ARCHIVED']),
  QA_PASSED: new Set(['APPROVED', 'DRAFTED', 'REJECTED', 'ARCHIVED']),
  APPROVED: new Set(['EXPORTED', 'DRAFTED', 'ARCHIVED']),
  EXPORTED: new Set(['PUBLISHED', 'EXPORTED', 'DRAFTED', 'ARCHIVED']),
  PUBLISHED: new Set(['PUBLISHED']),
  REJECTED: new Set(['DRAFTED', 'ARCHIVED']),
  ARCHIVED: new Set(['IDEA']),
};

export interface QaRunRecord {
  id: string;
  briefId: string;
  contentHash: string;
  passed: boolean;
  score: number;
  report: QualityReport;
  evaluatedAt: string;
}

export interface ApprovalRecord {
  id: string;
  briefId: string;
  qaRunId: string;
  contentHash: string;
  decision: 'approved' | 'rejected';
  reviewer: string;
  notes: string | null;
  decidedAt: string;
}

export type ExportTarget =
  | 'webtrah-bundle'
  | 'webtrah-draft-api'
  | 'reelcraft-bundle'
  | 'reelcraft-workspace';

export interface ExportAuditRecord {
  id: string;
  briefId: string;
  approvalId: string | null;
  target: ExportTarget;
  destination: string;
  idempotencyKey: string;
  dryRun: boolean;
  outcome: string;
  details: Record<string, unknown> | null;
  exportedAt: string;
}

interface RawQaRunRow {
  id: string;
  brief_id: string;
  content_hash: string;
  passed: number;
  score: number;
  report_json: string;
  evaluated_at: string;
}

interface RawApprovalRow {
  id: string;
  brief_id: string;
  qa_run_id: string;
  content_hash: string;
  decision: 'approved' | 'rejected';
  reviewer: string;
  notes: string | null;
  decided_at: string;
}

interface RawExportRow {
  id: string;
  brief_id: string;
  approval_id: string | null;
  target: ExportTarget;
  destination: string;
  idempotency_key: string;
  dry_run: number;
  outcome: string;
  details_json: string | null;
  exported_at: string;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const nested = (value as Record<string, unknown>)[key];
      if (nested !== undefined) {
        sorted[key] = canonicalize(nested);
      }
    }
    return sorted;
  }
  return value;
}

export function computeContentHash(payload: unknown): string {
  const serialized = JSON.stringify(canonicalize(payload));
  return crypto.createHash('sha256').update(serialized, 'utf8').digest('hex');
}

export function canTransition(from: LifecycleStatus, to: LifecycleStatus): boolean {
  return ALLOWED_TRANSITIONS[from].has(to);
}

export function assertTransition(from: LifecycleStatus, to: LifecycleStatus): void {
  if (!canTransition(from, to)) {
    throw new LifecycleError(`Invalid lifecycle transition from ${from} to ${to}`);
  }
}

function mapQaRun(row: RawQaRunRow): QaRunRecord {
  return {
    id: row.id,
    briefId: row.brief_id,
    contentHash: row.content_hash,
    passed: row.passed === 1,
    score: row.score,
    report: JSON.parse(row.report_json) as QualityReport,
    evaluatedAt: row.evaluated_at,
  };
}

function mapApproval(row: RawApprovalRow): ApprovalRecord {
  return {
    id: row.id,
    briefId: row.brief_id,
    qaRunId: row.qa_run_id,
    contentHash: row.content_hash,
    decision: row.decision,
    reviewer: row.reviewer,
    notes: row.notes,
    decidedAt: row.decided_at,
  };
}

function mapExport(row: RawExportRow): ExportAuditRecord {
  return {
    id: row.id,
    briefId: row.brief_id,
    approvalId: row.approval_id,
    target: row.target,
    destination: row.destination,
    idempotencyKey: row.idempotency_key,
    dryRun: row.dry_run === 1,
    outcome: row.outcome,
    details: row.details_json ? (JSON.parse(row.details_json) as Record<string, unknown>) : null,
    exportedAt: row.exported_at,
  };
}

export function transitionStatus(
  db: DatabaseSync,
  briefId: string,
  nextStatus: LifecycleStatus,
  now = new Date().toISOString(),
): LifecycleStatus {
  const repo = new ContentRepository(db);
  const item = repo.getContentItemById(briefId);
  if (!item) {
    throw new LifecycleError(`Content item not found: ${briefId}`);
  }

  assertTransition(item.status, nextStatus);
  db.prepare('UPDATE content_items SET status = ?, updated_at = ? WHERE id = ?').run(
    nextStatus,
    now,
    briefId,
  );
  return nextStatus;
}

// Automatically invalidates QA_PASSED/APPROVED/EXPORTED state when content changes.
export function syncContentHash(
  db: DatabaseSync,
  briefId: string,
  newHash: string,
  now = new Date().toISOString(),
): { invalidated: boolean; status: LifecycleStatus } {
  const repo = new ContentRepository(db);
  const item = repo.getContentItemById(briefId);
  if (!item) {
    throw new LifecycleError(`Content item not found: ${briefId}`);
  }

  if (item.contentHash === newHash) {
    return { invalidated: false, status: item.status };
  }

  const shouldRegress =
    item.status === 'QA_PASSED' || item.status === 'APPROVED' || item.status === 'EXPORTED';
  const nextStatus: LifecycleStatus = shouldRegress ? 'DRAFTED' : item.status;

  db.prepare(
    'UPDATE content_items SET content_hash = ?, status = ?, updated_at = ? WHERE id = ?',
  ).run(newHash, nextStatus, now, briefId);

  return { invalidated: shouldRegress, status: nextStatus };
}

export function getLatestQaRun(db: DatabaseSync, briefId: string): QaRunRecord | null {
  const row = db
    .prepare(
      'SELECT * FROM qa_runs WHERE brief_id = ? ORDER BY evaluated_at DESC, rowid DESC LIMIT 1',
    )
    .get(briefId) as RawQaRunRow | undefined;
  return row ? mapQaRun(row) : null;
}

export function getLatestApproval(db: DatabaseSync, briefId: string): ApprovalRecord | null {
  const row = db
    .prepare(
      'SELECT * FROM approvals WHERE brief_id = ? ORDER BY decided_at DESC, rowid DESC LIMIT 1',
    )
    .get(briefId) as RawApprovalRow | undefined;
  return row ? mapApproval(row) : null;
}

export function listExportsByBriefId(db: DatabaseSync, briefId: string): ExportAuditRecord[] {
  const rows = db
    .prepare('SELECT * FROM exports WHERE brief_id = ? ORDER BY exported_at DESC, rowid DESC')
    .all(briefId) as unknown as RawExportRow[];
  return rows.map(mapExport);
}

export function recordQaRun(db: DatabaseSync, report: QualityReport): QaRunRecord {
  const repo = new ContentRepository(db);
  const item = repo.getContentItemById(report.briefId);
  if (!item) {
    throw new LifecycleError(`Content item not found for QA run: ${report.briefId}`);
  }

  const nextStatus: LifecycleStatus = report.passed ? 'QA_PASSED' : 'DRAFTED';
  if (item.status === 'BRIEFED') {
    assertTransition(item.status, 'DRAFTED');
  } else if (item.status !== 'DRAFTED' && item.status !== 'QA_PASSED' && item.status !== 'REJECTED') {
    assertTransition(item.status, nextStatus);
  }

  runInTransaction(db, () => {
    db.prepare(
      `
      INSERT INTO qa_runs (id, brief_id, content_hash, passed, score, report_json, evaluated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
    ).run(
      report.runId,
      report.briefId,
      report.contentHash,
      report.passed ? 1 : 0,
      report.score,
      JSON.stringify(report),
      report.evaluatedAt,
    );

    db.prepare(
      'UPDATE content_items SET content_hash = ?, status = ?, updated_at = ? WHERE id = ?',
    ).run(report.contentHash, nextStatus, report.evaluatedAt, report.briefId);
  });

  const saved = getLatestQaRun(db, report.briefId);
  if (!saved) {
    throw new LifecycleError(`Failed to read back QA run ${report.runId}`);
  }
  return saved;
}

export function approveBrief(
  db: DatabaseSync,
  input: {
    briefId: string;
    reviewer: string;
    notes?: string | null;
    approvalId?: string;
    now?: string;
  },
): ApprovalRecord {
  if (!input.reviewer.trim()) {
    throw new LifecycleError('Human reviewer name is required to approve a brief');
  }

  const repo = new ContentRepository(db);
  const item = repo.getContentItemById(input.briefId);
  if (!item) {
    throw new LifecycleError(`Content item not found: ${input.briefId}`);
  }
  if (item.status !== 'QA_PASSED') {
    throw new LifecycleError(
      `Cannot approve brief "${input.briefId}" in status ${item.status}; brief must be in QA_PASSED`,
    );
  }

  const latestQa = getLatestQaRun(db, input.briefId);
  if (!latestQa || !latestQa.passed) {
    throw new LifecycleError(`No passing QualityReport found for brief "${input.briefId}"`);
  }
  if (latestQa.contentHash !== item.contentHash) {
    throw new LifecycleError(
      `Latest QualityReport hash does not match current content_hash for "${input.briefId}"; rerun QA`,
    );
  }

  const now = input.now ?? new Date().toISOString();
  const id = input.approvalId ?? `appr-${crypto.randomUUID().slice(0, 12)}`;

  runInTransaction(db, () => {
    db.prepare(
      `
      INSERT INTO approvals (id, brief_id, qa_run_id, content_hash, decision, reviewer, notes, decided_at)
      VALUES (?, ?, ?, ?, 'approved', ?, ?, ?)
      `,
    ).run(
      id,
      input.briefId,
      latestQa.id,
      item.contentHash,
      input.reviewer.trim(),
      input.notes ?? null,
      now,
    );

    db.prepare('UPDATE content_items SET status = ?, updated_at = ? WHERE id = ?').run(
      'APPROVED',
      now,
      input.briefId,
    );
  });

  const saved = getLatestApproval(db, input.briefId);
  if (!saved) {
    throw new LifecycleError(`Failed to read back approval record ${id}`);
  }
  return saved;
}

export function rejectBrief(
  db: DatabaseSync,
  input: {
    briefId: string;
    reviewer: string;
    notes: string;
    finalReject?: boolean;
    approvalId?: string;
    now?: string;
  },
): ApprovalRecord {
  if (!input.reviewer.trim()) {
    throw new LifecycleError('Reviewer name is required to reject a brief');
  }

  const repo = new ContentRepository(db);
  const item = repo.getContentItemById(input.briefId);
  if (!item) {
    throw new LifecycleError(`Content item not found: ${input.briefId}`);
  }

  const nextStatus: LifecycleStatus = input.finalReject ? 'REJECTED' : 'DRAFTED';
  assertTransition(item.status, nextStatus);

  const latestQa = getLatestQaRun(db, input.briefId);
  if (!latestQa) {
    throw new LifecycleError(`Cannot record rejection without an existing QA run for "${input.briefId}"`);
  }

  const now = input.now ?? new Date().toISOString();
  const id = input.approvalId ?? `rej-${crypto.randomUUID().slice(0, 12)}`;

  runInTransaction(db, () => {
    db.prepare(
      `
      INSERT INTO approvals (id, brief_id, qa_run_id, content_hash, decision, reviewer, notes, decided_at)
      VALUES (?, ?, ?, ?, 'rejected', ?, ?, ?)
      `,
    ).run(
      id,
      input.briefId,
      latestQa.id,
      item.contentHash,
      input.reviewer.trim(),
      input.notes,
      now,
    );

    db.prepare('UPDATE content_items SET status = ?, updated_at = ? WHERE id = ?').run(
      nextStatus,
      now,
      input.briefId,
    );
  });

  const saved = getLatestApproval(db, input.briefId);
  if (!saved) {
    throw new LifecycleError(`Failed to read back rejection record ${id}`);
  }
  return saved;
}

// Fail-closed approval check enforcing ADR-0005 before every live export or Draft-Only push.
export function assertApprovedForExport(
  db: DatabaseSync,
  briefId: string,
  currentContentHash: string,
): ApprovalRecord {
  const repo = new ContentRepository(db);
  const item = repo.getContentItemById(briefId);
  if (!item) {
    throw new LifecycleError(`Content item not found: ${briefId}`);
  }

  if (item.contentHash !== currentContentHash) {
    throw new LifecycleError(
      `Content hash drift detected for "${briefId}"; rerun QA and human approval before exporting`,
    );
  }

  if (item.status !== 'APPROVED' && item.status !== 'EXPORTED') {
    throw new LifecycleError(
      `Export blocked for "${briefId}": status is ${item.status} (must be APPROVED or EXPORTED)`,
    );
  }

  const latestApproval = getLatestApproval(db, briefId);
  if (!latestApproval || latestApproval.decision !== 'approved') {
    throw new LifecycleError(`Export blocked for "${briefId}": missing human approval record`);
  }
  if (latestApproval.contentHash !== currentContentHash) {
    throw new LifecycleError(
      `Export blocked for "${briefId}": approval hash does not match current content revision`,
    );
  }

  return latestApproval;
}

export function recordExport(
  db: DatabaseSync,
  input: {
    id?: string;
    briefId: string;
    approvalId: string | null;
    target: ExportTarget;
    destination: string;
    idempotencyKey: string;
    dryRun: boolean;
    outcome: 'success' | 'dry-run' | 'failed';
    details?: Record<string, unknown> | null;
    now?: string;
  },
): ExportAuditRecord {
  const now = input.now ?? new Date().toISOString();
  const id = input.id ?? `exp-${crypto.randomUUID().slice(0, 12)}`;

  runInTransaction(db, () => {
    db.prepare(
      `
      INSERT INTO exports (
        id, brief_id, approval_id, target, destination, idempotency_key,
        dry_run, outcome, details_json, exported_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
    ).run(
      id,
      input.briefId,
      input.approvalId,
      input.target,
      input.destination,
      input.idempotencyKey,
      input.dryRun ? 1 : 0,
      input.outcome,
      input.details ? JSON.stringify(input.details) : null,
      now,
    );

    if (!input.dryRun && input.outcome === 'success') {
      const repo = new ContentRepository(db);
      const item = repo.getContentItemById(input.briefId);
      if (item && (item.status === 'APPROVED' || item.status === 'EXPORTED')) {
        db.prepare('UPDATE content_items SET status = ?, updated_at = ? WHERE id = ?').run(
          'EXPORTED',
          now,
          input.briefId,
        );
      }
    }
  });

  const exportsList = listExportsByBriefId(db, input.briefId);
  const saved = exportsList.find((row) => row.id === id);
  if (!saved) {
    throw new LifecycleError(`Failed to read back export audit record ${id}`);
  }
  return saved;
}

export function markPublished(
  db: DatabaseSync,
  briefId: string,
  liveUrl: string,
  now = new Date().toISOString(),
): void {
  if (!/^https?:\/\/\S+$/i.test(liveUrl.trim())) {
    throw new LifecycleError(`Invalid live URL for markPublished: ${liveUrl}`);
  }
  const repo = new ContentRepository(db);
  const item = repo.getContentItemById(briefId);
  if (!item) {
    throw new LifecycleError(`Content item not found: ${briefId}`);
  }
  assertTransition(item.status, 'PUBLISHED');

  db.prepare(
    'UPDATE content_items SET status = ?, live_url = ?, updated_at = ? WHERE id = ?',
  ).run('PUBLISHED', liveUrl.trim(), now, briefId);
}

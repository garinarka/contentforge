export { openDatabase, runInTransaction, type OpenDatabaseOptions } from './db.js';
export {
  MIGRATIONS,
  getAppliedMigrationVersions,
  runMigrations,
  type Migration,
} from './migrations.js';
export {
  ClusterRepository,
  type ClusterProduct,
  type TopicClusterRecord,
  type UpsertClusterInput,
} from './cluster.repo.js';
export {
  ContentRepository,
  type CascadeProjectionRecord,
  type ContentItemRecord,
  type ContentTarget,
  type LifecycleStatus,
  type StoredClaimRecord,
  type UpsertContentItemInput,
  type UpsertProjectionInput,
} from './content.repo.js';
export {
  ALLOWED_TRANSITIONS,
  LifecycleError,
  approveBrief,
  assertApprovedForExport,
  assertTransition,
  canTransition,
  computeContentHash,
  getLatestApproval,
  getLatestQaRun,
  listExportsByBriefId,
  markPublished,
  recordExport,
  recordQaRun,
  rejectBrief,
  syncContentHash,
  transitionStatus,
  type ApprovalRecord,
  type ExportAuditRecord,
  type ExportTarget,
  type QaRunRecord,
} from './lifecycle.js';
export {
  CANNIBALIZATION_WARNING_THRESHOLD,
  checkCannibalization,
  computeJaccardSimilarity,
  normalizeKeyword,
  tokenizeKeyword,
  type CannibalizationCheckResult,
  type CannibalizationMatch,
} from './cannibalization.js';

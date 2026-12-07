# Contentforge Domain Model

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 3

---

## 1. Purpose

This document defines the canonical domain entities, relationships, lifecycle state machine, and domain invariants for Contentforge. Every SQLite table, Zod schema, projection adapter, and CLI command must honor these concepts without semantic drift.

---

## 2. Core Entities

### 2.1 `TopicCluster` (`DOM-TopicCluster`)
A strategic grouping of related content preventing fragmented publishing and keyword cannibalization.
- `id`: kebab-case identifier (e.g., `webtrah-kekerabatan-nusantara`, `reelcraft-audio-gadget-200k`)
- `product`: `'webtrah' | 'reelcraft' | 'shared'`
- `name`: human-readable cluster title
- `pillarKeyword`: canonical parent keyword or theme
- `description`: editorial goal and target audience
- `createdAt`, `updatedAt`

### 2.2 `ContentBrief` (`DOM-ContentBrief`)
The canonical **Hub** document (Single Source of Truth) for a unit of content before or during channel projection.
- `id` / `slug`: unique lowercase kebab-case `YYYY-MM-<short-slug>`
- `clusterId`: references `TopicCluster.id`
- `intent`: `'heritage-education' | 'product-guide' | 'affiliate-comparison' | 'affiliate-review' | 'general-education'`
- `targets`: non-empty array of `'webtrah-blog' | 'reelcraft-episode'`
- `primaryKeyword`: normalized primary topic/search phrase
- `secondaryKeywords`: supporting long-tail phrases
- `audiencePersona`: concise reader/viewer profile
- `coreThesis`: 1 to 2 sentences capturing the unique, concrete takeaway
- `claims`: array of `ClaimRecord` (Source & Claim Ledger)
- `cascadePlan`: optional 1-to-Many instructions specifying how many Reelcraft episodes derive from the brief and which angle each episode takes
- `scheduledDate`: optional `YYYY-MM-DD` editorial calendar slot
- `status`: current `LifecycleStatus`

### 2.3 `ClaimRecord` (`DOM-ClaimRecord`)
An atomic factual assertion attached to a `ContentBrief` (for example, a Javanese kinship level definition, a UU PDP legal principle, or a gadget battery benchmark).
- `id`: unique within the brief (`claim-01`, `claim-02`, ...)
- `category`: `'historical-cultural' | 'legal-privacy' | 'product-spec' | 'pricing-offer' | 'statistic' | 'editorial-opinion'`
- `statement`: concrete factual statement (zero em dashes)
- `sourceType`: `'official-pdp' | 'academic-reference' | 'statutory-law' | 'webtrah-internal-doc' | 'hands-on-test' | 'unverified-note'`
- `sourceRef`: URL, citation, or verified document path (nullable only for `editorial-opinion` or `unverified-note`)
- `verified`: boolean (`false` by default until verified against primary source or confirmed by human)
- `verifiedBy`: reviewer handle (nullable)
- `verifiedAt`: ISO-8601 timestamp (nullable)

### 2.4 `ChannelProjection` (`DOM-ChannelProjection`)
A channel-specific artifact generated from a `ContentBrief`. One `ContentBrief` can own:
- At most 1 active `webtrah-blog` projection (`WebtrahArticle` contract).
- Zero, 1, or N `reelcraft-episode` projections (`ReelcraftEpisode` contract), each with its own `episodeId` and angle (`DOM-CascadeLink`).

### 2.5 `QualityReport` (`DOM-QualityReport`)
An immutable, timestamped evaluation snapshot produced by the deterministic Quality Gate for a `ContentBrief` and its projections.
- `runId`, `briefId`, `evaluatedAt`
- `passed`: boolean (true ONLY when `blockers.length === 0` and `score >= 80`)
- `score`: integer `0..100`
- `blockers`: array of hard-fail rule violations (`ruleId`, `target`, `path`, `message`)
- `warnings`: array of non-blocking advisory improvements
- `metrics`: structured telemetry (word count, heading counts, keyword coverage, claim verification ratio, Reelcraft duration/caption stats)

### 2.6 `ApprovalRecord` (`DOM-ApprovalRecord`)
An explicit human editorial authorization recorded before any downstream export or Draft-Only push.
- `id`, `briefId`, `qaRunId` (must reference the latest passing `QualityReport`), `decision` (`'approved' | 'rejected'`), `reviewer`, `notes`, `decidedAt`

### 2.7 `ExportRecord` (`DOM-ExportRecord`)
An immutable audit log of every downstream export or Draft-Only HTTP push.
- `id`, `briefId`, `approvalId`, `target` (`'webtrah-bundle' | 'webtrah-draft-api' | 'reelcraft-bundle' | 'reelcraft-workspace'`), `destination`, `idempotencyKey`, `dryRun`, `outcome`, `exportedAt`

---

## 3. Canonical Lifecycle State Machine (`DOM-Lifecycle`)

```text
IDEA
  └─> RESEARCHED
        └─> BRIEFED
              └─> DRAFTED
                    └─> QA_PASSED ──(human reject)──> DRAFTED / REJECTED
                          │
                     (human approve)
                          ▼
                      APPROVED
                          │
                      (export)
                          ▼
                      EXPORTED
                          │
              (human marks live externally)
                          ▼
                      PUBLISHED

Any non-PUBLISHED state ─> ARCHIVED (reversible only to IDEA)
```

### State Machine Invariants
1. **No Unchecked Approval:** A brief cannot transition to `APPROVED` unless its latest `QualityReport` matches the current artifact content hash and has `passed === true`.
2. **Stale Approval Invalidation:** If a `ContentBrief` or any of its projected artifacts is edited after `APPROVED`, the state automatically regresses to `DRAFTED` and requires fresh QA + human approval before export.
3. **No Unapproved Export:** Production export (`--handoff-reelcraft` or Webtrah Draft API push without `--dry-run`) is strictly forbidden unless status is `APPROVED` or `EXPORTED` (re-exporting an already approved, unmodified revision).
4. **External Publish Marking:** `PUBLISHED` is set only by explicit human CLI confirmation (`cf mark-published --id=<id> --url=<live-url>`) after the user publishes inside Webtrah Filament or uploads the rendered Reelcraft MP4.

# ADR-0005: Mandatory Human Approval Gate and Draft-Only External Push

**Status:** ACCEPTED (Phase 0 Baseline)
**Authority Level:** 4
**Decision Type:** Architecture Decision Record
**Baseline:** Phase 0

---

## 1. Context

Fully autonomous content pipelines (such as cron-to-publish blog bots or social auto-posters) create severe reputational, historical, and platform-ban risks:
- In **Webtrah**, an unreviewed AI hallucination about Nusantara lineage terms, historical dates, or UU PDP privacy clauses damages family archive trust.
- In **Reelcraft**, unverified product claims or unofficial auto-posting bots risk TikTok Shop, Shopee Video, Instagram, or YouTube account bans.

## 2. Decision Drivers

- Preserve absolute human editorial authority (`Product Constitution 2.3`, `FACT-005`);
- Protect Webtrah production data and Reelcraft affiliate accounts;
- Maintain a tamper-evident audit trail of who approved which exact content revision (`FR-020`).

## 3. Considered Options

### Option A: Content-Hash-Bound Human Approval Gate + Draft-Only Webtrah Push + Safe Local Reelcraft Handoff
Exporting or pushing requires: (1) a passing `QualityReport` matching the exact current `content_hash`, and (2) an explicit `ApprovalRecord` created via `cf approve --id=<id> --reviewer=<name>` matching that same `content_hash`. Editing any artifact after approval automatically invalidates approval and returns status to `DRAFTED`. Webtrah HTTP push hardcodes `status: "draft"`. Reelcraft handoff enforces canonical path containment and no-overwrite by default.

### Option B: Automatic Export After Passing QA (`QA_PASSED -> EXPORTED`)
Faster unattended throughput, but allows unreviewed AI prose or outdated product claims to land in external systems without human sign-off.

## 4. Decision

Adopt **Option A**: **Content-Hash-Bound Mandatory Human Approval Gate** with **Draft-Only Webtrah Push** and **Path-Guarded Reelcraft Workspace Handoff**.

## 5. Rationale

Binding approval to the deterministic SHA-256 `content_hash` guarantees that the exact text and JSON reviewed by the human is what gets exported. Hardcoding `status: "draft"` at both the Zod schema layer and HTTP client layer guarantees Webtrah always retains final publishing control inside Filament.

## 6. Consequences

### Positive
- Eliminates silent post-approval tampering or unreviewed live publishing.
- Complies 100% with Webtrah's governance mindset and Reelcraft's compliance constitution.

### Negative / Trade-offs
- Requires one explicit `cf approve` command per brief before production export (mitigated by fast CLI ergonomics and `--dry-run` previews).

## 7. Constraints and Guardrails

- CLI commands MUST NOT offer a `--skip-approval` flag for live `--push-webtrah` or `--handoff-reelcraft` actions (`--dry-run` preview is allowed for inspection only).
- Cross-repo handoff to `<REELCRAFT_ROOT>/content/episodes/` must reject `..` traversal, symlink escapes, and overwrites without explicit `--force`.
- Social media auto-posting integrations remain permanently prohibited.

## 8. Verification

- Vitest state-machine and exporter tests assert that: (a) exporting unapproved or stale-hash items fails with explicit error, (b) Webtrah HTTP client always transmits `status: "draft"` with `Idempotency-Key` and redacts bearer tokens, and (c) Reelcraft handoff rejects path traversal and accidental overwrite.

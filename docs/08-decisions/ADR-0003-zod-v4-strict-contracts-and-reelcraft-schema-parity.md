# ADR-0003: Zod v4 Strict Contracts and Reelcraft EpisodeSchema v1.0 Parity

**Status:** ACCEPTED (Phase 0 Baseline)
**Authority Level:** 4
**Decision Type:** Architecture Decision Record
**Baseline:** Phase 0

---

## 1. Context

AI-assisted content pipelines frequently break downstream systems by emitting malformed JSON, oversized mobile titles, incompatible scene types, or missing SEO metadata. Meanwhile, Reelcraft (`v0.3.0`) already enforces a strict `zod@4.6.7` contract (`EpisodeSchema` v1.0) in `/home/garin/projects/reelcraft/src/schema/episode.schema.ts`.

## 2. Decision Drivers

- Guarantee 100% of Contentforge Reelcraft exports pass Reelcraft's `npm run validate:episode` without manual fixes (`FR-011`);
- Keep `contentforge` independently deployable and testable without fragile cross-repo TypeScript imports;
- Provide a clear, machine-validated JSON contract (`WebtrahArticleSchema` v1.0) for Webtrah's upcoming Laravel blog module (`FR-008`).

## 3. Considered Options

### Option A: Pinned `zod@4.6.7` Canonical Schemas + Explicit Reelcraft v1.0 Parity Schema
Pin `zod@4.6.7` (matching Reelcraft exactly) and define four canonical Zod schemas in `src/contracts/`: `ContentBriefSchema`, `WebtrahArticleSchema`, `ReelcraftEpisodeSchema` (exact parity mirror of Reelcraft v1.0), and `QualityReportSchema`, backed by automated parity tests.

### Option B: Direct Relative File Imports Across Repositories (`../../reelcraft/src/schema/...`)
Avoids duplicating schema code, but breaks repository isolation, fails CI if repos are checked out separately, and couples build/tsconfig lifecycles tightly.

### Option C: Unvalidated TypeScript Interfaces Only
Provides compile-time hints only; fails to catch malformed agent or LLM JSON outputs at runtime.

## 4. Decision

Adopt **Option A**: **Pinned `zod@4.6.7` runtime schemas** inside `src/contracts/`, maintaining strict version-locked parity (`schemaVersion: "1.0"`) with Reelcraft's `EpisodeSchema` v1.0.

## 5. Rationale

Runtime Zod validation turns both Agent-Driven drafts and BYOK LLM outputs into deterministic, fail-fast contracts. Pinning `zod@4.6.7` avoids subtle v3/v4 API mismatches with Reelcraft. Keeping the mirrored schema inside Contentforge preserves clean repo sovereignty while parity tests detect any drift immediately.

## 6. Consequences

### Positive
- Immediate, path-specific error diagnostics (`scenes[1].kind`, `hook.headline`, `seo.canonicalPath`) before human review.
- Zero broken JSON handoffs into Reelcraft or Webtrah.

### Negative / Trade-offs
- When Reelcraft bumps `schemaVersion` (e.g., to `"1.1"` or `"2.0"`), Contentforge must intentionally update `src/contracts/reelcraft.schema.ts` via a tracked task spec.

## 7. Constraints and Guardrails

- All four schemas must enforce recursive zero-em-dash (`\u2014`) checks (`EDIT-006`).
- `WebtrahArticleSchema` must lock `status: z.literal('draft')` so live publishing is structurally impossible from Contentforge.
- `ReelcraftEpisodeSchema` must enforce all Reelcraft v1.0 invariants documented in `REELCRAFT_BRIDGE_CONTRACT.md`.

## 8. Verification

- `npm run validate:contracts` and Vitest schema test suites assert both valid payloads and every negative compliance/parity edge case (em dashes, oversized hook/captions, invalid scene kinds, duration out of bounds, missing `ttsProvider`, non-draft Webtrah status).

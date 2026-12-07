# ADR-0006: Deterministic Editorial Quality, SEO, Cannibalization, and Anti-Slop Linter

**Status:** ACCEPTED (Phase 0 Baseline)
**Authority Level:** 4
**Decision Type:** Architecture Decision Record
**Baseline:** Phase 0

---

## 1. Context

Relying solely on LLM self-critique ("ask the AI if the article is good") is non-deterministic, expensive, and routinely misses subtle defects like em dashes (`\u2014`), invalid Webtrah internal links, keyword cannibalization across past posts, oversized Reelcraft caption cues, or unverified factual claims.

## 2. Decision Drivers

- Deterministic, reproducible, sub-2-second pass/fail evaluation (`NFR-003`, `NFR-007`);
- Zero LLM API cost for quality checking (`NFR-001`);
- Strict enforcement of Webtrah editorial/SEO rules (`EDIT-001..006`) and Reelcraft compliance parity (`EDIT-007`, `FACT-001..004`).

## 3. Considered Options

### Option A: Pure Deterministic TypeScript Quality Gate (`src/quality/`)
Rule-based TypeScript linters and scorers covering: Zod schema + Reelcraft parity, recursive zero-em-dash scan, curated Indonesian/English AI-slop phrase list, Webtrah SEO metadata/heading/word-count checks, verified internal-link graph check, SQLite keyword cannibalization (exact + token Jaccard overlap), and Claim Ledger verification check. Produces a persisted `QualityReport` JSON (`score 0..100`, `blockers[]`, `warnings[]`).

### Option B: LLM-as-a-Judge Quality Gate
Sends every draft to an external LLM for scoring. Flexible for subjective style, but slow, costly, non-deterministic, and unreliable for strict structural/character-limit/link invariants.

## 4. Decision

Adopt **Option A**: **Pure Deterministic TypeScript Quality Gate** (`cf qa`), leaving subjective editorial polish to the human reviewer and Agent-Driven Producer Mode.

## 5. Rationale

Deterministic linters run in milliseconds, work offline at Rp 0 cost, are 100% unit-testable, and guarantee hard invariants (em dashes, broken links, unverified claims, Reelcraft schema parity) can never slip through due to stochastic LLM variance.

## 6. Consequences

### Positive
- Consistent, auditable `QualityReport` snapshots linked directly to `approvals`.
- Fast feedback loop during both Agent-Driven and BYOK drafting.

### Negative / Trade-offs
- Deterministic phrase lists cannot detect every subtle stylistic weakness (mitigated by the mandatory Human Approval Gate and `antislop-copywriting` rules during drafting).

## 7. Constraints and Guardrails

- Hard blockers (`QA-BLK-001`..`QA-BLK-010`) must always force `passed: false` regardless of numeric score.
- Passing score threshold is locked at `>= 80` with `blockers.length === 0`.
- Linter rules must be pure functions operating on typed inputs and injected ledger snapshots so every rule has isolated unit tests.

## 8. Verification

- Dedicated Vitest suites test every `QA-BLK-*` rule, anti-slop phrase trigger, SEO length/heading check, Jaccard cannibalization threshold (`>= 0.60`), and exact scoring determinism.

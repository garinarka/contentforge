---
task_id: BUNDLE-003
status: DONE
priority: P0
phase: Phase 3 - Hybrid AI, Unified CLI, Reference Samples & MVP v0.1.0 Release
included_backlog_ids:
  - AI-001
  - AI-002
  - AI-003
  - CLI-001
  - CLI-002
  - QA-003
  - OPS-001
---

# Task BUNDLE-003

## 1. Objective

Complete Contentforge **MVP (`v0.1.0`)** by implementing the Hybrid AI layer (Agent-Driven zero-API context packets, `local-notes` research provider, and pluggable native-`fetch` BYOK LLM adapters for `gemini`, `openai`, `anthropic`, and `openrouter`), the unified `cf` CLI command surface with `--json` output and mandatory human approval gates, two committed Indonesian reference sample packs (Webtrah+Reelcraft heritage cascade and Reelcraft affiliate comparison), and the full 6-stage `npm run verify` pipeline (`validate:contracts` and `verify:pipeline`).

Once `BUNDLE-003` is verified `DONE`, Contentforge `v0.1.0` is production-ready for daily Producer Mode (`.agents/workflows/produce-content.md`) content operations supporting both Webtrah Blog and Reelcraft Video.

## 2. Authoritative References

- **Requirements:** `FR-003`, `FR-010`, `FR-013`, `FR-017`, `FR-018`, `FR-019`, `FR-020`, `FR-021`, `FR-022`, `NFR-001`, `NFR-002`, `NFR-003`, `NFR-004`, `NFR-005`, `NFR-006`, `NFR-007`
- **Domain, Editorial & Compliance Rules:** `DOM-Lifecycle`, `EDIT-001`..`EDIT-007`, `FACT-001`..`FACT-006`
- **Accepted ADRs:** `ADR-0001` (Local-First TS CLI & `node:sqlite`), `ADR-0002` (COPE Cascade), `ADR-0003` (Zod v4 & Reelcraft Parity), `ADR-0004` (Hybrid Agent-First & BYOK LLM Adapters), `ADR-0005` (Human Approval & Draft-Only Push), `ADR-0006` (Deterministic Quality Gate)
- **Specs:** `docs/03-architecture/PIPELINE_ARCHITECTURE.md`, `docs/04-content-contracts/*`, `docs/05-ai-adapters/HYBRID_AI_AND_RESEARCH_SPEC.md`, `docs/06-quality/QUALITY_GATE_AND_QA_BASELINE.md`, `docs/07-operations/LOCAL_CONTENT_OPS_WORKFLOW.md`, `docs/10-planning/MVP.md`

## 3. Selected Skills

- `antislop` + `antislop-copywriting` (`~/.gemini/config/skills/`): Ensures both committed Indonesian reference sample packs (`content/samples/`) read naturally in Warm Archival Heritage (Webtrah) and crisp spoken cadence (Reelcraft) with zero em dashes and zero banned AI-slop openings.
- `antislop-code` (`~/.gemini/config/skills/`): Keeps comments concise and focused on retry/security/governance invariants.
- `security-audit` (`~/.gemini/config/skills/`, guidance mode): Governs `.env` parsing without leaking secrets, BYOK LLM error redaction, and safe CLI path handling.

## 4. Scope & Exclusions

### In Scope
1. **Hybrid AI Context Packets, Research & Pluggable BYOK LLM Adapters (`AI-001`, `AI-002`, `AI-003`):**
   - `src/ai/types.ts`: `LlmProviderId`, `LlmGenerateRequest`, `LlmGenerateResponse`, `LlmProviderAdapter`, `ResearchNote`, `ResearchProvider`.
   - `src/ai/research/local-notes.provider.ts`: Zero-API `LocalNotesResearchProvider` extracting structured notes/URLs from `notes.md` plus `ingestResearchNotesIntoBrief` helper that always marks ingested candidate claims `verified: false` (`FACT-001`).
   - `src/ai/context-packet.ts`: Deterministic `buildContextPacket()` generating self-contained Markdown or JSON packets for Agent-Driven Mode (`Rp 0`) including brief data, SQLite cluster/internal-link memory, local notes, schema rules, and anti-slop rules.
   - `src/ai/providers/` (`gemini.adapter.ts`, `openai.adapter.ts`, `anthropic.adapter.ts`, `openrouter.adapter.ts`): Pluggable native-`fetch` BYOK adapters (`60s` timeout, reading API keys strictly from env, redacting secrets on errors, clean fail when key missing).
   - `src/ai/registry.ts`: Provider registry (`getLlmProvider`, `listLlmProviders`) and `generateValidatedJson()` enforcing Zod validation with at most `1` structured repair retry and refusing auto-verification of claims.
   - `src/ai/index.ts`.
2. **Unified `cf` CLI Command Surface (`CLI-001`, `CLI-002`):**
   - `src/cli/env.ts`: Zero-dependency local `.env` loader (never overrides ambient process env, never logs secrets).
   - `src/cli/args.ts`: Zero-dependency argument parser supporting subcommands, `--key=value`, `--key value`, and boolean flags (`--json`, `--dry-run`, `--push-webtrah`, `--handoff-reelcraft`, `--force`).
   - `src/cli/commands/`: Modular handlers wired through `src/cli/index.ts`:
     - `init`
     - `cluster:add`, `cluster:list`, `cluster:check`
     - `brief:new`, `brief:sync`
     - `packet`
     - `project` (`--mode=agent` default, `--mode=llm --provider=<id>` optional)
     - `qa`
     - `approve`, `reject`
     - `export` (`--dry-run`, `--push-webtrah`, `--handoff-reelcraft`, `--force`)
     - `mark-published`
     - `status`, `calendar`
   - Every command supports `--json` structured output and returns clear non-zero exit codes on governance/validation failures.
3. **Reference Samples & Full 6-Stage Verification (`QA-003`, `OPS-001`):**
   - `content/samples/2026-12-kekerabatan-nusantara-cascade/`: Verified 1-to-Many Indonesian cascade (`brief.json`, `notes.md`, `projections/webtrah-article.json` >= 850 words Warm Archival Heritage prose, `projections/reelcraft/2026-12-urutan-buyut-canggah.json`).
   - `content/samples/2026-12-tws-200k-affiliate-pack/`: Verified Reelcraft affiliate comparison fixture (`brief.json`, `projections/reelcraft/2026-12-tws-200k-compare.json`).
   - `scripts/validate-contracts.ts` (`npm run validate:contracts`): Validates every sample fixture against canonical Zod schemas + Reelcraft v1.0 parity, runs SQLite migrations on an ephemeral DB, and confirms `evaluateQualityGate` passes (`passed === true`, `score >= 80`, `0` blockers).
   - `scripts/verify-pipeline.ts` (`npm run verify:pipeline`): End-to-end smoke execution (`init -> cluster:add -> brief:sync -> qa -> approve -> export` including local bundles, temp Reelcraft workspace handoff, and Webtrah dry-run push) verifying every generated artifact and cleaning up temp outputs.
   - `package.json`: Bump version to `0.1.0`, add `cf`, `validate:contracts`, `verify:pipeline`, and wire the full 6-stage `npm run verify` (`typecheck`, `lint`, `validate:contracts`, `test`, `verify:pipeline`, `verify:hygiene`).
4. **Automated Tests (`tests/`):**
   - `tests/ai.adapters.test.ts` (context packet determinism, `local-notes` unverified-claim guard, all 4 BYOK adapters mocked via `fetchImpl`, 1-retry Zod repair, secret redaction)
   - `tests/cli.e2e.test.ts` (end-to-end `cf` CLI lifecycle against isolated temp workspace & DB including `--json` output, unapproved export blocking, approval, export, and `mark-published`)

### Out of Scope (Deferred to Phase 4 / V1)
- Localhost web dashboard UI (`V1-001`).
- Live third-party SERP/GSC connectors (`V1-002`).
- Automated child-process execution of Reelcraft `npm run render` (`V1-003`).
- Webtrah live sitemap/API sync-back (`V1-004`).
- Local MCP server (`V1-005`).

## 5. Allowed & Protected Paths

- **Allowed Paths (Create/Modify):**
  - `package.json`, `package-lock.json` (only if version sync needed; zero new dependencies added)
  - `src/ai/**`
  - `src/cli/**`
  - `content/samples/**`
  - `scripts/validate-contracts.ts`, `scripts/verify-pipeline.ts`
  - `tests/ai.adapters.test.ts`, `tests/cli.e2e.test.ts`
  - `README.md` (status line update to MVP `v0.1.0` COMPLETE once verified)
  - `docs/10-planning/tasks/BUNDLE-003.md`, `docs/10-planning/BACKLOG.md`, `PROJECT_STATE.md`, `SESSION_HANDOFF.md`
- **Protected Paths (Do Not Modify Without New Human Approval):**
  - `AGENTS.md`, `docs/00-product/**`, `docs/01-requirements/**`, `docs/02-domain/**`, `docs/03-architecture/**`, `docs/04-content-contracts/**`, `docs/05-ai-adapters/**`, `docs/06-quality/**`, `docs/07-operations/**`, `docs/08-decisions/**`, `docs/09-ai/**`, `.agents/**`

## 6. Dependencies, Assumptions & Trade-offs

- **Zero New Dependencies:** All BYOK HTTP adapters, `.env` loading, and CLI arg parsing use Node 24 built-ins (`fetch`, `node:fs`, `node:path`, `node:sqlite`) so `node_modules` stays lean and audit-clean.
- **Cross-Repo Smoke Parity Check:** In addition to Contentforge's own parity tests, during verification we can verify our sample `episode.json` fixtures match Reelcraft's `EpisodeSchema` v1.0 constraints cleanly.
- **Risk & Mitigation (LLM JSON Drift):** LLMs occasionally wrap JSON in Markdown code fences (` ```json ... ``` `) or omit a required field. Mitigated by stripping JSON fences safely before parsing and running at most `1` structured repair retry feeding exact Zod issue paths back to the model; failing cleanly if still invalid.
- **Risk & Mitigation (Secret Exposure in CLI Errors or Logs):** Mitigated by loading `.env` silently without echoing values and passing all HTTP/adapter error messages through `redactError()`.

## 7. Acceptance Criteria

- [x] `src/ai/context-packet.ts` produces deterministic Markdown/JSON context packets at Rp 0 API cost, and `src/ai/research/local-notes.provider.ts` extracts notes while keeping ingested candidate claims `verified: false`.
- [x] `src/ai/providers/` implements `gemini`, `openai`, `anthropic`, and `openrouter` behind `LlmProviderAdapter` with native `fetch()`, unconfigured-key guard, `generateValidatedJson` 1-retry Zod repair, and secret redaction.
- [x] `src/cli/` implements the full `cf` command suite (`init`, `cluster:add|list|check`, `brief:new|sync`, `packet`, `project`, `qa`, `approve`, `reject`, `export`, `mark-published`, `status`, `calendar`) with `--json` output and fail-closed approval enforcement.
- [x] Both Indonesian reference samples (`content/samples/2026-12-kekerabatan-nusantara-cascade/` and `content/samples/2026-12-tws-200k-affiliate-pack/`) pass `QualityReport` (`passed: true`, `score >= 80`, `0` blockers, zero em dashes, zero banned AI-slop).
- [x] `scripts/validate-contracts.ts` (`npm run validate:contracts`) and `scripts/verify-pipeline.ts` (`npm run verify:pipeline`) pass cleanly end-to-end.
- [x] `package.json` is bumped to `0.1.0` and wires all 6 verification stages in `npm run verify`.
- [x] All Vitest suites (`tests/ai.adapters.test.ts`, `tests/cli.e2e.test.ts`, plus Phase 1 and Phase 2 suites) pass cleanly.
- [x] One fresh, uninterrupted run of full 6-stage `npm run verify` and `git diff --check` exits `0`.
- [x] State reconciliation completed (`BUNDLE-003.md` `DONE`, `BACKLOG.md`, `PROJECT_STATE.md`, `SESSION_HANDOFF.md`, `README.md` phase badge) and clean SSH-signed local commits created without pushing.

## 8. Verification Commands

```bash
npm run verify
# Executes all 6 CI-parity stages sequentially:
# 1. npm run typecheck           (tsc --noEmit)
# 2. npm run lint                (eslint .)
# 3. npm run validate:contracts  (tsx scripts/validate-contracts.ts)
# 4. npm run test                (vitest run)
# 5. npm run verify:pipeline     (tsx scripts/verify-pipeline.ts)
# 6. npm run verify:hygiene      (tsx scripts/verify-hygiene.ts)

git diff --check
```

## 9. Rollback Considerations

All Phase 3 code lives in new modules (`src/ai/`, `src/cli/`, `content/samples/`, `scripts/validate-contracts.ts`, `scripts/verify-pipeline.ts`, and 2 new test files) plus `package.json` script additions. Rollback is cleanly achieved via `git revert` of the `BUNDLE-003` commits without affecting Phase 1 or Phase 2 foundations.

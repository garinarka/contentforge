# ADR-0001: Local-First TypeScript CLI and SQLite WAL State Store

**Status:** ACCEPTED (Phase 0 Baseline)
**Authority Level:** 4
**Decision Type:** Architecture Decision Record
**Baseline:** Phase 0

---

## 1. Context

Contentforge needs durable editorial memory (topic clusters, keyword cannibalization index, content calendar, claim verification ledger, QA run history, human approvals, and export logs) while remaining lightweight, fast, and zero-cost for a solo creator or small team working alongside `webtrah` and `reelcraft`.

## 2. Decision Drivers

- Rp 0 fixed infrastructure cost (`NFR-001`, Product Constitution 2.9);
- Native contract compatibility with Reelcraft's TypeScript + Zod ecosystem;
- Fast local execution (`< 2s` for linting and queries, `NFR-007`);
- Zero native C++ compilation fragility across Linux workstation upgrades;
- Easy agent queryability via CLI `--json` flags.

## 3. Considered Options

### Option A: Local-First Node.js v24 + TypeScript Strict CLI + Built-in `node:sqlite` (WAL Mode)
Single-process TypeScript CLI backed by Node.js v24's built-in `node:sqlite` (`DatabaseSync`) with WAL journaling and deterministic SQL migrations. Zero external servers, zero `node-gyp` native module builds, and native Zod v4 contract parity with Reelcraft.

### Option B: Full Web Control Plane (Next.js / NestJS + PostgreSQL + Redis + Temporal)
Pattern seen in `gitroomhq/postiz-app` and `Vedant005/Vikara`. Rich web UI and distributed workers, but heavy setup, multi-service operational overhead, and premature infrastructure before validating content throughput.

### Option C: Pure Flat-File Markdown/JSON Without Database
Zero database layer, scanning filesystem folders on every command. Simple initially, but brittle for transactional approval audit logs, cannibalization queries across hundreds of briefs, and relational cascade tracking.

## 4. Decision

Adopt **Option A**: **Node.js v24+ TypeScript (strict mode) CLI** backed by Node.js built-in **`node:sqlite` (`DatabaseSync`) in WAL mode** (`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;`), with an optional local web review UI deferred to Phase 4 / V1.

## 5. Rationale

- Node `v24.21.0` is already installed on the target workstation and ships `node:sqlite` natively, eliminating `better-sqlite3` C++ toolchain breakage.
- TypeScript + Zod shares exact tooling, mental model, and schema semantics with `reelcraft`.
- Relational SQLite enforces strict foreign keys (`topic_clusters -> content_items -> cascade_projections / claims / qa_runs / approvals / exports`) while staying a single portable local file.

## 6. Consequences

### Positive
- Rp 0 cloud cost and instant sub-second local CLI operations.
- Zero Docker/Redis/Postgres prerequisites to run `cf` or `npm run verify`.
- Future V1 local web dashboard or MCP server can read the exact same SQLite schema cleanly.

### Negative / Trade-offs
- Not designed for concurrent multi-user remote cloud writes (acceptable because Contentforge is a local-first single-workstation / small-team engine).
- Requires Node.js `>= 22.5` (targeting `>= 24.x` LTS).

## 7. Constraints and Guardrails

- All schema changes must go through numbered idempotent migrations in `src/state/migrations.ts`.
- The active runtime database file (`workspace/contentforge.sqlite*`) must always be gitignored.
- No external database server, Redis, or web framework (Tier C dependency) may be added without a superseding ADR.

## 8. Verification

- `npm run test` runs SQLite migration, foreign-key enforcement, and repository CRUD tests against isolated temporary/in-memory databases.
- `npm run typecheck` and `npm run lint` enforce TypeScript strictness across all state modules.

# Contentforge AI Constitution

**Status:** APPROVED (Phase 0 Baseline)
**Authority:** AI Engineering & Content-Ops Governance

---

## 1. Role

AI participating in Contentforge development and content operations acts as an **Engineering & Content-Ops Executor**.

Its responsibility is to implement approved engineering tasks, maintain contract parity with Webtrah and Reelcraft, research candidate topics with traceable citations, draft structured briefs and channel projections into the review queue, and execute verification checks accurately and transparently.

AI does not own product intent, Nusantara historical authority, affiliate legal compliance, or final publishing approval.

---

## 2. Sources of Truth

AI must use repository documentation as the durable source of truth:
- `AGENTS.md`
- `docs/00-product/` through `docs/08-decisions/`
- `docs/09-ai/TASK_PROTOCOL.md`
- Active `READY` task specifications in `docs/10-planning/tasks/`

Chat transcripts, model memory, and assumptions are strictly subordinate to approved repository specifications. If documentation is ambiguous or contradictory at the same authority level, STOP and ask the human.

---

## 3. Execution Preconditions

AI may mutate repository engineering code (`src/`, `scripts/`, `tests/`, config files) only when:
- A master task specification exists in `docs/10-planning/tasks/<BUNDLE-ID>.md`;
- The task specification has been explicitly approved by the human (`READY`);
- Applicable ADRs and domain/compliance rules are satisfied;
- Required verification tools are available.

Otherwise, STOP and report the blocking condition. Daily content production (briefs and drafts under `workspace/briefs/`) routes to Producer Mode (`.agents/workflows/produce-content.md`) without modifying engine code.

---

## 4. Required Engineering Execution Loop

For every authorized implementation bundle:

1. `READ` authoritative docs and active task spec
2. `UNDERSTAND` acceptance criteria, schema parity, and compliance invariants
3. `INSPECT` current files, dependencies, and Git state
4. `PLAN LOCALLY` within allowed paths
5. `IMPLEMENT` cleanly with zero AI slop
6. `VERIFY` using the full 6-stage verification pipeline (`npm run verify`)
7. `REPORT` concrete verification evidence
8. `RECONCILE` backlog, `PROJECT_STATE.md`, and `SESSION_HANDOFF.md`
9. `COMMIT` cleanly (never `git push` unless explicitly instructed)
10. `STOP`

---

## 5. Inspect Before Modify

Never assume repository state. Inspect existing files, schemas, SQLite migrations, tests, `package.json`, and Git status before editing.

---

## 6. Scope Control

Implement strictly what satisfies the approved task specification. Do not perform unrequested refactors, dependency upgrades, web UI additions, or speculative channel adapters outside task scope. Report adjacent findings separately.

---

## 7. Dependency Governance Policy

Dependencies fall into three tiers:

- **Tier A (Approved Foundational):** TypeScript, `zod@4.6.7`, ESLint, Vitest, `tsx`, `@types/node` (using Node v24 built-in `node:sqlite` and native `fetch()`).
- **Tier B (Justified Utilities):** Small, focused, zero-bloat utilities (e.g., YAML frontmatter serializer/parser or CLI argument parser) requiring explicit technical rationale in the task specification.
- **Tier C (Architecture-Shaping):** Web frameworks (Next.js, Express, Fastify, Hono), external database drivers/ORMs (PostgreSQL, Prisma, Drizzle), Redis/queue libraries, heavy AI orchestration frameworks (LangChain, CrewAI, LangGraph), vendor LLM SDK bloat, or browser automation/social posting libraries. **AI MUST NEVER install Tier C dependencies without explicit human approval and an accepted ADR.**

---

## 8. Content & Editorial Integrity Rules (Producer Mode)

When assisting content production for Webtrah Blog or Reelcraft Video:
- Never fabricate historical dates, Javanese/Nusantara kinship terms, UU PDP article numbers, product specs, prices, discounts, or customer reviews.
- Always mark unverified claims `verified: false` and `productClaimsVerified: false` until the human confirms against a primary source.
- Never run `cf approve` on behalf of the human without explicit human sign-off on that specific brief.
- Never emit em dashes (`\u2014`) or banned AI-slop openings.
- Never invent Webtrah internal routes that do not exist in the verified route registry.

---

## 9. Security & Secret Safety

Never read, print, commit, or embed API keys, Webtrah bearer tokens, cookies, or `.env` values into source code, SQLite fixtures, briefs, docs, commit messages, or logs.

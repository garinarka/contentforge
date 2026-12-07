---
trigger: always_on
---

# Task Lifecycle and Repository Safety Governance (Contentforge)

## 1. Purpose and Scope

This rule defines mandatory Git safety checks, task specification approval gates, verification standards, persistent anti-slop and editorial invariants, state reconciliation, and commit discipline for Contentforge.

## 2. Git Safety Pre-Flight

Once the Git repository is initialized in Phase 1:
- Before planning or mutation, inspect `git status --short --branch`.
- Never discard, overwrite, stash, reset, or commit pre-existing unrelated USER changes without explicit authorization.
- Never commit local runtime artifacts (`workspace/contentforge.sqlite*`, `out/`, `.env`) or temporary scratch files.

## 3. Task Specification & Approval Gate

Every new engineering implementation bundle requires exactly one master specification at:

```text
docs/10-planning/tasks/<BUNDLE-ID>.md
```

It must begin with `# Task <BUNDLE-ID>`, list all bundled backlog IDs in `included_backlog_ids`, and define scope, exclusions, assumptions, dependencies, allowed/protected paths, authoritative rules, acceptance criteria, tests, and exact verification commands.

Present the specification to the USER and STOP for explicit approval (`READY`). Do not write implementation code before approval.

## 4. Non-Negotiable Verification Pipeline

Once Phase 1 establishes the workspace, before declaring any code bundle complete, execute one fresh, uninterrupted run of:

```bash
npm run verify
```

Which must execute all stages defined in `docs/06-quality/QUALITY_GATE_AND_QA_BASELINE.md`:
1. `npm run typecheck` (`tsc --noEmit`)
2. `npm run lint` (`eslint .`)
3. `npm run validate:contracts` (sample briefs, SQLite migrations, Reelcraft v1.0 parity assertions)
4. `npm run test` (`vitest run`)
5. `npm run verify:pipeline` (end-to-end sample cascade smoke export)
6. `npm run verify:hygiene` (zero em dashes and secret-leak scan)

No stage may be skipped, narrowed, or weakened to force a pass. Also verify `git diff --check`.

## 5. Persistent Anti-Slop, Approval & Parity Invariants

- **Zero Em Dashes (`\u2014`):** Forbidden in all documentation, briefs, Webtrah articles, JSON-LD, Reelcraft episodes, scripts, captions, and commit messages.
- **Draft-Only Webtrah Push:** `WebtrahArticleSchema` and `draft-push.client.ts` must strictly enforce `status: "draft"`.
- **Mandatory Human Approval Gate:** Production export (`--handoff-reelcraft` or `--push-webtrah` without `--dry-run`) must fail closed unless status is `APPROVED` (matching current `content_hash`).
- **Reelcraft Schema Parity:** Every exported `episode.json` must satisfy all Reelcraft `EpisodeSchema` v1.0 invariants.
- **Cross-Repo Path Containment:** All filesystem handoffs to `REELCRAFT_ROOT` must validate canonical paths and refuse overwrites unless `--force` is explicitly passed.
- **Clean Code Comments:** Never narrate obvious code; document only state-machine invariants, parity rules, or security/compliance rationale.

## 6. State Reconciliation

After verification passes:
- Mark bundled rows in `docs/10-planning/BACKLOG.md` as `COMPLETE`.
- Check every completed `- [ ]` box to `- [x]` in `docs/10-planning/tasks/<BUNDLE-ID>.md` and update status to `DONE`.
- Append a sequential checkpoint at the bottom of `PROJECT_STATE.md` and `SESSION_HANDOFF.md` without overwriting prior history, and update top-level snapshot metadata.

## 7. Commit & Push Boundary

- Stage only approved bundle files and state reconciliation files.
- Commit subject format: `<type>(<scope>): <lowercase summary> [<BUNDLE-ID>]`.
- Do not add AI co-author trailers.
- NEVER run `git push`; pushing belongs strictly to the USER.

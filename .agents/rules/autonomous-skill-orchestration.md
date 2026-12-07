---
trigger: always_on
---

# Autonomous Agent Governance and Skill Orchestration (Contentforge)

## 1. Purpose and Workflow Routing

This rule is always active alongside `.agents/rules/task-lifecycle-governance.md`. It defines persistent constraints, skill routing, editorial/SEO guardrails, fact-integrity boundaries, and handoff discipline for Contentforge.

Executable workflows are split strictly by intent:

1. **Engineering Mode (building or modifying engine code, Zod contracts, SQLite migrations, quality linters, adapters, or CLI):**
   @../workflows/full-chat-workflow.md
2. **Producer Mode (researching topics and producing Webtrah blog drafts and/or Reelcraft video episode packages without modifying engine code):**
   @../workflows/produce-content.md

When the USER asks to produce content (e.g., `Bikin artikel ...`, `Bikin konten ...`, `Cascade konten ...`, `/produce-content`), automatically follow `@../workflows/produce-content.md` without creating an engineering `BUNDLE` task spec.

When the USER says `Lanjutkan pekerjaan`, `Lanjut`, `Kerjakan berikutnya`, or requests engine/code changes, automatically follow `@../workflows/full-chat-workflow.md`.

Precedence:
1. Explicit USER instructions.
2. Safety, fact integrity, and repository governance (`AGENTS.md`, `PRODUCT_CONSTITUTION.md`, `COMPLIANCE_AND_FACT_INTEGRITY.md`).
3. This always-on rule and `task-lifecycle-governance.md`.
4. The active workflow.
5. Applicable skill instructions.

## 2. Mandatory Skill Discovery

For every governed task:
1. Inspect available skills in:
   - Workspace root: `.agents/skills/` (if installed later)
   - Global root: `~/.gemini/config/skills/` (including the global `antislop` suite and `security-audit`)
2. Read applicable `SKILL.md` files completely before writing copy, UI, or security-sensitive code.
3. Briefly report which skills were selected and why.

Never hard-code machine-specific absolute home paths inside committed scripts or documentation.

## 3. Skill Routing for Contentforge

### Editorial Copy & Anti-Slop Craft
- ALWAYS consult `docs/02-domain/EDITORIAL_AND_SEO_RULES.md` and `antislop-copywriting` before drafting Webtrah blog articles, Reelcraft hooks/scripts, or social post captions:
  - Zero em dashes (`\u2014`) across all briefs, articles, JSON-LD, Reelcraft episodes, scripts, captions, docs, and commit messages.
  - Zero banned Indonesian/English AI-slop openings or filler phrases.
  - Natural Indonesian tone: Warm Archival Heritage for Webtrah, crisp punchy spoken cadence for Reelcraft.

### Fact Integrity, SEO & Contract Parity
- ALWAYS check `docs/02-domain/COMPLIANCE_AND_FACT_INTEGRITY.md` and `docs/04-content-contracts/` before drafting or modifying contract validators.
- Never flip `verified: true` or `productClaimsVerified: true` without explicit primary source verification or human confirmation.
- Never auto-run `cf approve` or push live published content.

### Security & Verification
- Use `security-audit` when implementing or reviewing cross-repo path containment (`src/security/path-guard.ts`), secret redaction (`src/security/redaction.ts`), BYOK LLM HTTP clients, or Webtrah Draft-Only Push authentication.
- Use `antislop-code` to keep comments concise and limited to state-machine invariants, parity rationale, and compliance rules.
- Verify every code change end-to-end with `npm run verify` before reporting completion.

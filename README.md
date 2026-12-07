# Contentforge

**Specification-Driven Multi-Channel Content Automation & Operations Engine for Webtrah & Reelcraft**

**Current Phase:** Phase 0 - Specification & Governance Baseline (`DOC-001`..`DOC-006` COMPLETE, Ready for Phase 1 `BUNDLE-001`)

---

## 1. What Is Contentforge?

Contentforge is a local-first, contract-driven **Content Operations & Automation Engine** built in **TypeScript + Zod v4 + SQLite** to power content production across two sister ecosystems from a single canonical source of truth:

1. **Webtrah Blog (`webtrah`):** Authoritative, SEO-structured Indonesian articles on Nusantara genealogy, *Trah* heritage, historical date preservation, kinship systems, family archive stewardship, and UU PDP family privacy, exported as clean Markdown + Frontmatter + JSON-LD + internal-link manifests (plus optional Draft-Only HTTP push to Laravel).
2. **Reelcraft Video (`reelcraft`):** Compliance-ready, Zod-validated 9:16 short-form video packages (`episode.json` v1.0, voiceover script, caption cues, provenance metadata, and multi-platform social post copy) for affiliate marketing and educational channels, exported cleanly into Reelcraft's `content/episodes/` workspace.

Built on the **COPE (Create Once, Publish Everywhere)** Hub-and-Spoke model, Contentforge lets a solo creator or small team take a single verified topic brief and route it to Webtrah only, Reelcraft only, or a **1-to-Many Cascade** (for example, turning one Webtrah heritage guide into 1 SEO pillar article plus 2 short educational Reelcraft videos, or turning one verified product comparison into 2 affiliate video episodes).

---

## 2. Core Principles

- **Contract-First, Zero Drift:** Every brief, blog package, and video episode is strictly validated by Zod v4 schemas (`zod@4.6.7`, aligned with Reelcraft).
- **Fact Integrity & Editorial Truthfulness:** Every historical fact (Webtrah) or product specification (Reelcraft) is tracked in a structured Source & Claim Ledger; unverified claims block final approval.
- **Mandatory Human Approval Gate:** AI and CLI pipelines research, structure, draft, and lint automatically, then pause at `QA_PASSED` until a human explicitly approves export or Draft-Only push.
- **Hybrid AI, Zero Forced Subscription:** Works 100% natively in **Agent-Driven Mode** (zero extra API cost during Antigravity/coding-agent sessions) while supporting pluggable **BYOK LLM Adapters** (`gemini`, `openai`, `anthropic`, `openrouter`) via local `.env`.
- **Anti-Slop & Compliance Built In:** Deterministic quality gates enforce zero em dashes (`\u2014`), anti-AI-slop phrase checks, SEO structure checks, keyword cannibalization guards, and Reelcraft platform compliance invariants.
- **Local-First, Rp 0 Infrastructure:** SQLite (WAL mode) + CLI + filesystem artifacts run locally with zero recurring server cost.

---

## 3. Reverse-Engineered Benchmark Foundations

Contentforge synthesizes proven architectural patterns from six open-source content automation systems, stripping away SaaS bloat and account-risking auto-posting bots (detailed in [BENCHMARK_REVERSE_ENGINEERING.md](docs/00-product/BENCHMARK_REVERSE_ENGINEERING.md)):

1. **`clawnify/OpenSEO`:** Topic cluster planning, SERP grounding with zero-API fallback, local-first SQLite state, and structured SEO scoring.
2. **`GalMoussan/Content-factory`:** Deterministic 5-stage pipeline (`Intake -> Research -> Draft/Project -> QualityGate -> Approve/Export`) with explicit quality rubric gates.
3. **`AI-Answer/ContentRepurposeSystem`:** COPE 1-to-Many Content Cascade and coding-agent workflow integration.
4. **`enveryurtsever/envoraicms`:** Automated SEO JSON-LD (`Article`, `FAQPage`), canonical/OG metadata, and multi-provider BYOK LLM adapter layer.
5. **`Vedant005/Vikara`:** Strict separation between Ingestion, Canonical Semantic Representation, and Channel Projection Adapters.
6. **`gitroomhq/postiz-app`:** Editorial lifecycle state machine, content calendar management, and agent-queryable CLI/JSON surface.

---

## 4. Repository Documentation Map

All development is governed by specification-driven engineering. Start with [AGENTS.md](AGENTS.md).

- [AGENTS.md](AGENTS.md): Mandatory entry point, reading order, authority hierarchy, and engineering rules.
- [PROJECT_STATE.md](PROJECT_STATE.md): Operational snapshot of current phase and completed milestones.
- [SESSION_HANDOFF.md](SESSION_HANDOFF.md): Recovery guide for starting any new human or AI session.
- `docs/00-product/`: [Product Constitution](docs/00-product/PRODUCT_CONSTITUTION.md), [PRD](docs/00-product/PRD.md), [Scope](docs/00-product/SCOPE.md), and [Benchmark Reverse Engineering](docs/00-product/BENCHMARK_REVERSE_ENGINEERING.md).
- `docs/01-requirements/`: [Requirement Baseline](docs/01-requirements/REQUIREMENT_BASELINE.md) and [Traceability Matrix](docs/01-requirements/TRACEABILITY_MATRIX.md).
- `docs/02-domain/`: [Domain Model](docs/02-domain/DOMAIN_MODEL.md), [Editorial & SEO Rules](docs/02-domain/EDITORIAL_AND_SEO_RULES.md), and [Compliance & Fact Integrity](docs/02-domain/COMPLIANCE_AND_FACT_INTEGRITY.md).
- `docs/03-architecture/`: [Pipeline Architecture](docs/03-architecture/PIPELINE_ARCHITECTURE.md).
- `docs/04-content-contracts/`: [Content Brief Contract](docs/04-content-contracts/CONTENT_BRIEF_CONTRACT.md), [Webtrah Blog Contract](docs/04-content-contracts/WEBTRAH_BLOG_CONTRACT.md), and [Reelcraft Bridge Contract](docs/04-content-contracts/REELCRAFT_BRIDGE_CONTRACT.md).
- `docs/05-ai-adapters/`: [Hybrid AI & Research Spec](docs/05-ai-adapters/HYBRID_AI_AND_RESEARCH_SPEC.md).
- `docs/06-quality/`: [Quality Gate & QA Baseline](docs/06-quality/QUALITY_GATE_AND_QA_BASELINE.md).
- `docs/07-operations/`: [Local Content Ops Workflow](docs/07-operations/LOCAL_CONTENT_OPS_WORKFLOW.md).
- `docs/08-decisions/`: Architecture Decision Records (`ADR-0001` through `ADR-0006`).
- `docs/09-ai/`: [AI Constitution](docs/09-ai/AI_CONSTITUTION.md) and [Task Protocol](docs/09-ai/TASK_PROTOCOL.md).
- `docs/10-planning/`: [MVP](docs/10-planning/MVP.md), [Roadmap](docs/10-planning/ROADMAP.md), [Backlog](docs/10-planning/BACKLOG.md), and task specifications.

---

## 5. Planned CLI Workflow (Post-Phase 1 Implementation)

```bash
# 1. Create a new canonical brief (or cascade brief for Webtrah + Reelcraft)
npm run cf -- brief:new --slug=2026-12-istilah-kekerabatan-jawa --targets=webtrah-blog,reelcraft-episode

# 2. Check topic/keyword dedup and cluster coverage in SQLite
npm run cf -- cluster:check --keyword="istilah kekerabatan jawa"

# 3. Draft / project channel packages (Agent-Driven or BYOK LLM adapter)
npm run cf -- project --id=2026-12-istilah-kekerabatan-jawa --mode=agent

# 4. Run deterministic editorial, SEO, anti-slop, and Reelcraft parity quality gate
npm run cf -- qa --id=2026-12-istilah-kekerabatan-jawa

# 5. Human approval gate (required before export or draft push)
npm run cf -- approve --id=2026-12-istilah-kekerabatan-jawa --reviewer="garin"

# 6. Export validated packages (Webtrah bundle / Draft API push, Reelcraft episode handoff)
npm run cf -- export --id=2026-12-istilah-kekerabatan-jawa

# 7. Run full engineering verification pipeline
npm run verify
```

For daily brain-dump-to-content operations assisted by an AI agent, invoke Producer Mode (`.agents/workflows/produce-content.md`).

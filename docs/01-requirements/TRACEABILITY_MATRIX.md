# Contentforge Traceability Matrix

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 2

---

## 1. Purpose

This matrix maps every MVP requirement (`FR-*` and `NFR-*`) to governing domain/editorial/compliance rules, accepted ADRs, primary architectural or contract specifications, and rolling-wave backlog workstreams.

---

## 2. Requirements Traceability Table

| Req ID | Summary | Domain / Editorial / Compliance Rules | Governing ADRs | Primary Spec | Backlog IDs |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `FR-001` | Local SQLite WAL state store & migrations | `DOM-ContentItem`, `DOM-TopicCluster` | `ADR-0001` | `PIPELINE_ARCHITECTURE.md` | `FOUND-001`, `STATE-001` |
| `FR-002` | Explicit content lifecycle state machine | `DOM-Lifecycle` | `ADR-0001`, `ADR-0005` | `DOMAIN_MODEL.md`, `PIPELINE_ARCHITECTURE.md` | `STATE-002` |
| `FR-003` | Topic cluster & editorial calendar CLI | `DOM-TopicCluster`, `EDIT-004` | `ADR-0001` | `LOCAL_CONTENT_OPS_WORKFLOW.md` | `STATE-001`, `CLI-001` |
| `FR-004` | Duplicate & keyword cannibalization guard | `EDIT-004` | `ADR-0001`, `ADR-0006` | `EDITORIAL_AND_SEO_RULES.md` | `STATE-003`, `QA-002` |
| `FR-005` | Canonical `ContentBrief` Zod v4 schema | `DOM-ContentBrief` | `ADR-0002`, `ADR-0003` | `CONTENT_BRIEF_CONTRACT.md` | `CONTRACT-001` |
| `FR-006` | Structured Source & Claim Ledger | `FACT-001`, `FACT-002` | `ADR-0002`, `ADR-0003` | `CONTENT_BRIEF_CONTRACT.md`, `COMPLIANCE_AND_FACT_INTEGRITY.md` | `CONTRACT-001`, `STATE-001` |
| `FR-007` | 1-to-Many COPE Content Cascade | `DOM-CascadeLink` | `ADR-0002` | `PIPELINE_ARCHITECTURE.md` | `STATE-002`, `ADAPTER-003` |
| `FR-008` | `WebtrahArticle` schema & bundle export | `EDIT-001`, `EDIT-002`, `EDIT-003` | `ADR-0002`, `ADR-0003` | `WEBTRAH_BLOG_CONTRACT.md` | `CONTRACT-002`, `ADAPTER-001` |
| `FR-009` | Verified Webtrah internal link graph | `EDIT-005` | `ADR-0002`, `ADR-0006` | `WEBTRAH_BLOG_CONTRACT.md`, `EDITORIAL_AND_SEO_RULES.md` | `ADAPTER-001`, `QA-002` |
| `FR-010` | Authenticated Draft-Only Webtrah HTTP Push | `FACT-005` | `ADR-0005` | `WEBTRAH_BLOG_CONTRACT.md` | `ADAPTER-001`, `CLI-002` |
| `FR-011` | Strict Reelcraft `EpisodeSchema` v1.0 parity | `FACT-003`, `FACT-004`, `EDIT-007` | `ADR-0003` | `REELCRAFT_BRIDGE_CONTRACT.md` | `CONTRACT-003` |
| `FR-012` | Complete Reelcraft production bundle (VO/captions/manifest) | `FACT-003`, `FACT-004`, `EDIT-007` | `ADR-0002`, `ADR-0003` | `REELCRAFT_BRIDGE_CONTRACT.md` | `ADAPTER-002` |
| `FR-013` | Safe Reelcraft workspace filesystem handoff | `FACT-006` | `ADR-0005` | `REELCRAFT_BRIDGE_CONTRACT.md` | `ADAPTER-002`, `CLI-002` |
| `FR-014` | Recursive zero-em-dash & copy hygiene guard | `EDIT-006` | `ADR-0006` | `QUALITY_GATE_AND_QA_BASELINE.md` | `QA-001` |
| `FR-015` | Anti-AI-slop & SEO/editorial rubric scorer | `EDIT-001..007` | `ADR-0006` | `EDITORIAL_AND_SEO_RULES.md`, `QUALITY_GATE_AND_QA_BASELINE.md` | `QA-001`, `QA-002` |
| `FR-016` | Fact & compliance blocking gate | `FACT-001..004` | `ADR-0005`, `ADR-0006` | `COMPLIANCE_AND_FACT_INTEGRITY.md` | `QA-002` |
| `FR-017` | Agent-Driven zero-API-cost mode & context packets | `DOM-ContentBrief` | `ADR-0004` | `HYBRID_AI_AND_RESEARCH_SPEC.md` | `AI-001`, `OPS-001` |
| `FR-018` | Pluggable BYOK LLM adapters (`gemini`/`openai`/`anthropic`/`openrouter`) | `FACT-006` | `ADR-0004` | `HYBRID_AI_AND_RESEARCH_SPEC.md` | `AI-002` |
| `FR-019` | Pluggable research grounding with zero-API fallback | `FACT-001` | `ADR-0004` | `HYBRID_AI_AND_RESEARCH_SPEC.md` | `AI-001`, `AI-003` |
| `FR-020` | Mandatory Human Approval CLI gate & audit log | `FACT-005` | `ADR-0005` | `DOMAIN_MODEL.md`, `LOCAL_CONTENT_OPS_WORKFLOW.md` | `STATE-002`, `CLI-002` |
| `FR-021` | Unified CLI (`cf`) with `--json` agent output | `DOM-Lifecycle` | `ADR-0001` | `LOCAL_CONTENT_OPS_WORKFLOW.md` | `CLI-001`, `CLI-002` |
| `FR-022` | Daily Producer Mode workflow (`produce-content.md`) | `EDIT-001..007`, `FACT-001..006` | `ADR-0004`, `ADR-0005` | `LOCAL_CONTENT_OPS_WORKFLOW.md` | `OPS-001` |
| `NFR-001` | Local-first Rp 0 fixed infrastructure cost | - | `ADR-0001`, `ADR-0004` | `PIPELINE_ARCHITECTURE.md` | `FOUND-001`, `STATE-001` |
| `NFR-002` | Strict TypeScript, ESLint, and 6-stage `npm run verify` | - | `ADR-0001` | `QUALITY_GATE_AND_QA_BASELINE.md` | `FOUND-002`, `QA-003` |
| `NFR-003` | Deterministic quality & schema evaluation | - | `ADR-0003`, `ADR-0006` | `QUALITY_GATE_AND_QA_BASELINE.md` | `QA-001`, `QA-002` |
| `NFR-004` | Zero secret leakage (`.env` only + log redaction) | `FACT-006` | `ADR-0004` | `AGENTS.md`, `HYBRID_AI_AND_RESEARCH_SPEC.md` | `FOUND-001`, `AI-002`, `QA-003` |
| `NFR-005` | Cross-repo path-traversal & overwrite protection | `FACT-006` | `ADR-0005` | `REELCRAFT_BRIDGE_CONTRACT.md` | `ADAPTER-002`, `QA-003` |
| `NFR-006` | Extensible channel and LLM adapter architecture | - | `ADR-0002`, `ADR-0004` | `PIPELINE_ARCHITECTURE.md` | `ADAPTER-001..003`, `AI-002` |
| `NFR-007` | Sub-2-second local lint and validation latency | - | `ADR-0001`, `ADR-0006` | `QUALITY_GATE_AND_QA_BASELINE.md` | `QA-001`, `QA-003` |

# ADR-0004: Hybrid Agent-First Workflow and Pluggable BYOK LLM Adapters

**Status:** ACCEPTED (Phase 0 Baseline)
**Authority Level:** 4
**Decision Type:** Architecture Decision Record
**Baseline:** Phase 0

---

## 1. Context

Many open-source content automation tools force users to pay for specific LLM APIs and SERP subscriptions before generating a single draft. Conversely, pure prompt-only coding-agent skills lack deterministic headless CLI automation when a user later wants to run batch drafting via their own API keys.

## 2. Decision Drivers

- Support Rp 0 daily operation inside Antigravity / coding-agent sessions (`FR-017`, `NFR-001`);
- Support optional headless CLI projection using user-owned API keys (`gemini`, `openai`, `anthropic`, `openrouter`) (`FR-018`);
- Avoid heavy vendor SDK dependency bloat and prevent secret leakage (`NFR-004`).

## 3. Considered Options

### Option A: Hybrid Agent-First Context Packets + Native-`fetch` Pluggable BYOK LLM Adapters
Default mode (`--mode=agent`) compiles deterministic context packets for coding agents and ingests/validates their structured JSON drafts at Rp 0 cost. Optional mode (`--mode=llm --provider=<id>`) invokes pluggable `LlmProviderAdapter` implementations over Node 24 native `fetch()` using `.env` keys with strict Zod validation and at most 1 repair retry.

### Option B: Mandatory Paid LLM API Only (LangChain / CrewAI / Vendor SDKs)
Forces ongoing API billing even when working interactively inside an AI coding session, and adds large third-party framework dependencies.

### Option C: Pure Agent-Only Without Any LLM Adapter Interface
Zero API flexibility when the user wants scripted CLI generation later.

## 4. Decision

Adopt **Option A**: **Hybrid Agent-First + Native-`fetch` Pluggable BYOK LLM Adapters** (`gemini`, `openai`, `anthropic`, `openrouter`), paired with a zero-API-fallback `ResearchProvider` (`local-notes`).

## 5. Rationale

This directly synthesizes the best of `AI-Answer/ContentRepurposeSystem` (zero-API coding-agent velocity) and `enveryurtsever/envoraicms` / `clawnify/OpenSEO` (provider-agnostic BYOK LLM generation with zero-API fallback), while using Node 24's built-in `fetch()` to keep dependencies minimal and auditable.

## 6. Consequences

### Positive
- Works immediately out of the box with zero API keys configured.
- Clean migration path to BYOK batch automation whenever desired by setting `.env` keys.
- Easy to mock HTTP calls deterministically in Vitest without live network flakiness.

### Negative / Trade-offs
- Native `fetch()` adapters must carefully maintain provider request/response payload shapes (mitigated by small, focused adapter modules and mocked unit tests).

## 7. Constraints and Guardrails

- All API keys live strictly in gitignored `.env`; adapters must pass all error messages through `src/security/redaction.ts`.
- Neither Agent-Driven mode nor BYOK LLM mode may ever auto-set `verified: true` on unverified factual claims or bypass the Human Approval Gate.
- No heavy orchestration frameworks (LangChain, CrewAI, LangGraph) may be installed in MVP without a superseding ADR.

## 8. Verification

- Vitest tests verify context packet determinism, adapter unconfigured-key handling, structured JSON parse + 1-retry validation, and secret redaction across mocked HTTP error responses.

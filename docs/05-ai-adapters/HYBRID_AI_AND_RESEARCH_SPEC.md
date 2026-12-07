# Hybrid AI & Research Grounding Specification

**Status:** APPROVED (Phase 0 Baseline)
**Authority Level:** 5

---

## 1. Purpose

This document specifies Contentforge's hybrid AI architecture: supporting **Agent-Driven Mode** (Rp 0 extra LLM API cost inside Antigravity / coding-agent sessions) as a first-class workflow alongside optional **Pluggable BYOK LLM Adapters** and **Research Grounding Providers** (`ADR-0004`).

---

## 2. Two Supported Execution Modes

### 2.1 Mode A: Agent-Driven Zero-API-Cost Mode (Primary Default)
Designed for daily interactive production inside an AI coding agent session (`.agents/workflows/produce-content.md`):
1. `cf packet --id=<brief-id>` compiles a deterministic, self-contained **Context Packet** (Markdown or JSON) containing:
   - The `ContentBrief` metadata and verified/unverified `ClaimRecord[]`.
   - Existing cluster articles/episodes from SQLite (for internal linking and anti-cannibalization).
   - Target schema constraints (`WebtrahArticleSchema` v1.0 and/or Reelcraft `EpisodeSchema` v1.0 character/duration rules).
   - Active anti-slop rules and zero-em-dash constraints.
2. The AI agent reads the context packet, conducts any needed research with explicit citations, and writes the projected JSON artifacts into `workspace/briefs/<brief-id>/projections/`.
3. `cf qa --id=<brief-id>` validates, scores, and persists the `QualityReport` deterministically in SQLite.
4. No external LLM API key is required or called.

### 2.2 Mode B: Pluggable BYOK LLM Adapter Mode (Optional CLI Automation)
Designed for headless CLI drafting or batch projection when the user provides their own API key in `.env`:

```typescript
export type LlmProviderId = 'gemini' | 'openai' | 'anthropic' | 'openrouter';

export interface LlmGenerateRequest {
  systemPrompt: string;
  userPrompt: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat: 'json';
}

export interface LlmGenerateResponse {
  provider: LlmProviderId;
  model: string;
  rawText: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

export interface LlmProviderAdapter {
  readonly id: LlmProviderId;
  isConfigured(env: NodeJS.ProcessEnv): boolean;
  generate(request: LlmGenerateRequest): Promise<LlmGenerateResponse>;
}
```

#### Environment Variables (Strictly in Gitignored `.env`)
- `CONTENTFORGE_LLM_PROVIDER` (`gemini` | `openai` | `anthropic` | `openrouter`)
- `GEMINI_API_KEY` + optional `GEMINI_MODEL` (default `gemini-2.5-flash`)
- `OPENAI_API_KEY` + optional `OPENAI_MODEL` (default `gpt-4.1-mini`)
- `ANTHROPIC_API_KEY` + optional `ANTHROPIC_MODEL` (default `claude-sonnet-4-5`)
- `OPENROUTER_API_KEY` + optional `OPENROUTER_MODEL`

#### Strict Schema-Validated Output & Retry Guard
- Every BYOK adapter uses native `fetch()` (Node 24 built-in, zero heavy vendor SDK bloat in MVP) with explicit request timeout (`60s`).
- Returned JSON is parsed and validated through Zod (`WebtrahArticleSchema` or `ReelcraftEpisodeSchema`).
- If Zod validation fails, the runner performs at most `1` structured repair retry feeding exact Zod issue paths back to the model; if still invalid, it fails cleanly and never persists corrupt drafts.
- **Fact Honesty Enforcement:** BYOK adapters are structurally forbidden from flipping `verified: true` on claims or `productClaimsVerified: true` on affiliate offers.

---

## 3. Research Grounding with Zero-API Fallback

Inspired by `clawnify/OpenSEO`'s graceful degradation model:

```typescript
export interface ResearchNote {
  title: string;
  url: string | null;
  snippet: string;
  sourceType: 'official-pdp' | 'academic-reference' | 'statutory-law' | 'webtrah-internal-doc' | 'hands-on-test' | 'unverified-note';
}

export interface ResearchProvider {
  readonly id: string;
  isConfigured(env: NodeJS.ProcessEnv): boolean;
  gather(query: string, context?: { notesPath?: string }): Promise<ResearchNote[]>;
}
```

- **MVP Built-in Provider (`local-notes`):** Reads optional `workspace/briefs/<brief-id>/notes.md` (and any user/agent-supplied source notes) with zero network calls and zero API keys.
- **Future Pluggable Providers (V1):** Optional SERP/search connectors (SerpAPI, Tavily, Brave Search) can register behind the same `ResearchProvider` interface via an accepted ADR without altering core brief logic.

---

## 4. Security & Secret Redaction Rules

1. Never log `Authorization`, `x-api-key`, or query-string `?key=` values in console output, error messages, or SQLite tables (`NFR-004`).
2. All HTTP errors from BYOK adapters or Webtrah Draft Push must pass through `src/security/redaction.ts` before printing or storing.
3. Never use `eval()` or unsafe dynamic code execution on LLM outputs.

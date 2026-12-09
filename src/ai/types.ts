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
  generate(
    request: LlmGenerateRequest,
    options?: {
      env?: NodeJS.ProcessEnv;
      fetchImpl?: typeof fetch;
      timeoutMs?: number;
    },
  ): Promise<LlmGenerateResponse>;
}

export interface ResearchNote {
  title: string;
  url: string | null;
  snippet: string;
  sourceType:
    | 'official-pdp'
    | 'academic-reference'
    | 'statutory-law'
    | 'webtrah-internal-doc'
    | 'hands-on-test'
    | 'unverified-note';
}

export interface ResearchProvider {
  readonly id: string;
  isConfigured(env: NodeJS.ProcessEnv): boolean;
  gather(query: string, context?: { notesPath?: string }): Promise<ResearchNote[]>;
}

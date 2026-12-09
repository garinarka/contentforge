import type { z } from 'zod';
import { AnthropicLlmAdapter } from './providers/anthropic.adapter.js';
import { GeminiLlmAdapter } from './providers/gemini.adapter.js';
import { OpenAiLlmAdapter } from './providers/openai.adapter.js';
import { OpenRouterLlmAdapter } from './providers/openrouter.adapter.js';
import type { LlmGenerateRequest, LlmProviderAdapter, LlmProviderId } from './types.js';

const ADAPTERS: Readonly<Record<LlmProviderId, LlmProviderAdapter>> = {
  gemini: new GeminiLlmAdapter(),
  openai: new OpenAiLlmAdapter(),
  anthropic: new AnthropicLlmAdapter(),
  openrouter: new OpenRouterLlmAdapter(),
};

export function listLlmProviders(): LlmProviderId[] {
  return Object.keys(ADAPTERS) as LlmProviderId[];
}

export function getLlmProvider(id: LlmProviderId): LlmProviderAdapter {
  const adapter = ADAPTERS[id];
  if (!adapter) {
    throw new Error(`Unsupported LLM provider "${String(id)}"`);
  }
  return adapter;
}

export function extractJsonFromText(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}

// Validates LLM JSON against a Zod schema with at most 1 structured repair retry (ADR-0004).
export async function generateValidatedJson<T>(input: {
  adapter: LlmProviderAdapter;
  request: LlmGenerateRequest;
  schema: z.ZodType<T>;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{ data: T; attempts: number; model: string }> {
  let activePrompt = input.request.userPrompt;
  let lastError = 'Unknown validation error';

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const response = await input.adapter.generate(
      { ...input.request, userPrompt: activePrompt },
      {
        env: input.env,
        fetchImpl: input.fetchImpl,
        timeoutMs: input.timeoutMs,
      },
    );

    const jsonText = extractJsonFromText(response.rawText);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText) as unknown;
    } catch (error) {
      lastError = `Invalid JSON syntax: ${error instanceof Error ? error.message : String(error)}`;
      activePrompt = [
        input.request.userPrompt,
        '',
        `Previous output failed JSON parsing (${lastError}). Return strictly valid JSON with zero markdown fences.`,
      ].join('\n');
      continue;
    }

    const result = input.schema.safeParse(parsedJson);
    if (result.success) {
      return { data: result.data, attempts: attempt, model: response.model };
    }

    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
      .join('; ');
    lastError = `Schema validation failed: ${issues}`;

    activePrompt = [
      input.request.userPrompt,
      '',
      `Previous JSON failed schema validation (${issues}). Fix every listed field and return strictly valid JSON.`,
    ].join('\n');
  }

  throw new Error(`LLM output failed validation after 2 attempts (${lastError})`);
}

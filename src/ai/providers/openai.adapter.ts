import { redactError, redactSecrets } from '../../security/index.js';
import type { LlmGenerateRequest, LlmGenerateResponse, LlmProviderAdapter } from '../types.js';

export class OpenAiLlmAdapter implements LlmProviderAdapter {
  readonly id = 'openai' as const;

  isConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
    return Boolean(env.OPENAI_API_KEY?.trim());
  }

  async generate(
    request: LlmGenerateRequest,
    options: { env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch; timeoutMs?: number } = {},
  ): Promise<LlmGenerateResponse> {
    const env = options.env ?? process.env;
    const apiKey = env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not configured in .env');
    }

    const model = request.model ?? env.OPENAI_MODEL?.trim() ?? 'gpt-4.1-mini';
    const fetchFn = options.fetchImpl ?? globalThis.fetch;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 60_000);

    try {
      const response = await fetchFn('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: request.temperature ?? 0.3,
          max_tokens: request.maxTokens ?? 4096,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: request.systemPrompt },
            { role: 'user', content: request.userPrompt },
          ],
        }),
        signal: controller.signal,
      });

      const bodyText = await response.text();
      if (!response.ok) {
        throw new Error(
          `OpenAI HTTP ${response.status}: ${redactSecrets(bodyText.slice(0, 300), [apiKey])}`,
        );
      }

      const data = JSON.parse(bodyText) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const rawText = data.choices?.[0]?.message?.content ?? '';
      if (!rawText) {
        throw new Error('OpenAI returned an empty response payload');
      }

      return {
        provider: this.id,
        model,
        rawText,
        usage: {
          inputTokens: data.usage?.prompt_tokens,
          outputTokens: data.usage?.completion_tokens,
        },
      };
    } catch (error) {
      throw new Error(redactError(error, [apiKey]));
    } finally {
      clearTimeout(timeout);
    }
  }
}

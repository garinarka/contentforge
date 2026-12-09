import { redactError, redactSecrets } from '../../security/index.js';
import type { LlmGenerateRequest, LlmGenerateResponse, LlmProviderAdapter } from '../types.js';

export class AnthropicLlmAdapter implements LlmProviderAdapter {
  readonly id = 'anthropic' as const;

  isConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
    return Boolean(env.ANTHROPIC_API_KEY?.trim());
  }

  async generate(
    request: LlmGenerateRequest,
    options: { env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch; timeoutMs?: number } = {},
  ): Promise<LlmGenerateResponse> {
    const env = options.env ?? process.env;
    const apiKey = env.ANTHROPIC_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY is not configured in .env');
    }

    const model = request.model ?? env.ANTHROPIC_MODEL?.trim() ?? 'claude-sonnet-4-5';
    const fetchFn = options.fetchImpl ?? globalThis.fetch;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 60_000);

    try {
      const response = await fetchFn('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          max_tokens: request.maxTokens ?? 4096,
          temperature: request.temperature ?? 0.3,
          system: request.systemPrompt,
          messages: [{ role: 'user', content: request.userPrompt }],
        }),
        signal: controller.signal,
      });

      const bodyText = await response.text();
      if (!response.ok) {
        throw new Error(
          `Anthropic HTTP ${response.status}: ${redactSecrets(bodyText.slice(0, 300), [apiKey])}`,
        );
      }

      const data = JSON.parse(bodyText) as {
        content?: Array<{ type?: string; text?: string }>;
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      const rawText = data.content?.find((part) => part.type === 'text')?.text ?? '';
      if (!rawText) {
        throw new Error('Anthropic returned an empty response payload');
      }

      return {
        provider: this.id,
        model,
        rawText,
        usage: {
          inputTokens: data.usage?.input_tokens,
          outputTokens: data.usage?.output_tokens,
        },
      };
    } catch (error) {
      throw new Error(redactError(error, [apiKey]));
    } finally {
      clearTimeout(timeout);
    }
  }
}

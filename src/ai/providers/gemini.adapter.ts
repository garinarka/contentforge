import { redactError, redactSecrets } from '../../security/index.js';
import type { LlmGenerateRequest, LlmGenerateResponse, LlmProviderAdapter } from '../types.js';

export class GeminiLlmAdapter implements LlmProviderAdapter {
  readonly id = 'gemini' as const;

  isConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
    return Boolean(env.GEMINI_API_KEY?.trim());
  }

  async generate(
    request: LlmGenerateRequest,
    options: { env?: NodeJS.ProcessEnv; fetchImpl?: typeof fetch; timeoutMs?: number } = {},
  ): Promise<LlmGenerateResponse> {
    const env = options.env ?? process.env;
    const apiKey = env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured in .env');
    }

    const model = request.model ?? env.GEMINI_MODEL?.trim() ?? 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const fetchFn = options.fetchImpl ?? globalThis.fetch;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 60_000);

    try {
      const response = await fetchFn(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: request.userPrompt }] }],
          generationConfig: {
            temperature: request.temperature ?? 0.3,
            maxOutputTokens: request.maxTokens ?? 4096,
            responseMimeType: 'application/json',
          },
        }),
        signal: controller.signal,
      });

      const bodyText = await response.text();
      if (!response.ok) {
        throw new Error(
          `Gemini HTTP ${response.status}: ${redactSecrets(bodyText.slice(0, 300), [apiKey])}`,
        );
      }

      const data = JSON.parse(bodyText) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      if (!rawText) {
        throw new Error('Gemini returned an empty response payload');
      }

      return {
        provider: this.id,
        model,
        rawText,
        usage: {
          inputTokens: data.usageMetadata?.promptTokenCount,
          outputTokens: data.usageMetadata?.candidatesTokenCount,
        },
      };
    } catch (error) {
      throw new Error(redactError(error, [apiKey]));
    } finally {
      clearTimeout(timeout);
    }
  }
}

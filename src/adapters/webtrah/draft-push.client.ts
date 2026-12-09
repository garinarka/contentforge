import { WebtrahArticleSchema, type WebtrahArticle } from '../../contracts/index.js';
import { redactError, redactSecrets } from '../../security/index.js';
import { buildWebtrahJsonLd, type WebtrahJsonLdGraph } from './jsonld-builder.js';

export interface WebtrahDraftPushConfig {
  apiUrl: string;
  apiToken: string;
  timeoutMs?: number;
}

export interface WebtrahDraftPushInput {
  article: WebtrahArticle;
  contentHash: string;
  approvalAudit: {
    approvalId: string;
    reviewer: string;
    decidedAt: string;
  };
  dryRun?: boolean;
  config: WebtrahDraftPushConfig;
  fetchImpl?: typeof fetch;
}

export interface WebtrahDraftPushResult {
  dryRun: boolean;
  endpoint: string;
  idempotencyKey: string;
  httpStatus: number | null;
  statusLockedToDraft: true;
  previewHeaders?: Record<string, string>;
  responseBody?: unknown;
}

export interface WebtrahDraftPushPayload {
  article: WebtrahArticle & { status: 'draft' };
  seoSchemaJsonLd: WebtrahJsonLdGraph;
  approvalAudit: {
    approvalId: string;
    reviewer: string;
    decidedAt: string;
  };
}

export function buildWebtrahIdempotencyKey(briefId: string, contentHash: string): string {
  return `cf-${briefId}-${contentHash.slice(0, 16)}`;
}

// Re-validates WebtrahArticle and hardcodes status="draft" immediately prior to HTTP transmission.
export async function pushWebtrahDraft(
  input: WebtrahDraftPushInput,
): Promise<WebtrahDraftPushResult> {
  const validated = WebtrahArticleSchema.parse(input.article);
  if (validated.status !== 'draft') {
    throw new Error('FACT-005 violation: Webtrah HTTP push permits status="draft" only');
  }

  const endpoint = input.config.apiUrl.trim();
  const token = input.config.apiToken.trim();
  if (!endpoint || !/^https?:\/\/\S+$/i.test(endpoint)) {
    throw new Error('WEBTRAH_BLOG_API_URL must be a valid http(s) URL');
  }
  if (!token) {
    throw new Error('WEBTRAH_BLOG_API_TOKEN is required for Webtrah Draft-Only Push');
  }

  const idempotencyKey = buildWebtrahIdempotencyKey(validated.briefId, input.contentHash);
  const payload: WebtrahDraftPushPayload = {
    article: { ...validated, status: 'draft' },
    seoSchemaJsonLd: buildWebtrahJsonLd(validated),
    approvalAudit: input.approvalAudit,
  };

  if (input.dryRun) {
    return {
      dryRun: true,
      endpoint: redactSecrets(endpoint, [token]),
      idempotencyKey,
      httpStatus: null,
      statusLockedToDraft: true,
      previewHeaders: {
        Authorization: 'Bearer [REDACTED]',
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
    };
  }

  const fetchFn = input.fetchImpl ?? globalThis.fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), input.config.timeoutMs ?? 30_000);

  try {
    const response = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const rawText = await response.text();
    let parsedBody: unknown = rawText;
    try {
      parsedBody = rawText ? (JSON.parse(rawText) as unknown) : null;
    } catch {
      parsedBody = redactSecrets(rawText, [token]);
    }

    if (!response.ok) {
      throw new Error(
        `Webtrah draft push failed with HTTP ${response.status}: ${redactSecrets(rawText.slice(0, 300), [token])}`,
      );
    }

    return {
      dryRun: false,
      endpoint: redactSecrets(endpoint, [token]),
      idempotencyKey,
      httpStatus: response.status,
      statusLockedToDraft: true,
      responseBody: parsedBody,
    };
  } catch (error) {
    throw new Error(redactError(error, [token]));
  } finally {
    clearTimeout(timeout);
  }
}

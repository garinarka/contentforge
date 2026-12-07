const SECRET_PATTERNS: ReadonlyArray<{ pattern: RegExp; replacement: string }> = [
  { pattern: /\b(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, replacement: '$1[REDACTED]' },
  {
    pattern: /\b(x-api-key|api-key|authorization)(\s*[:=]\s*)(?!Bearer\b)[^\s,;'"`]+/gi,
    replacement: '$1$2[REDACTED]',
  },
  {
    pattern: /([?&](?:key|api_key|apikey|token|access_token)=)[^&\s'"`]+/gi,
    replacement: '$1[REDACTED]',
  },
  { pattern: /\bsk-ant-[A-Za-z0-9_-]{10,}\b/g, replacement: '[REDACTED]' },
  { pattern: /\bsk-or-v1-[A-Za-z0-9_-]{10,}\b/g, replacement: '[REDACTED]' },
  { pattern: /\bsk-[A-Za-z0-9_-]{16,}\b/g, replacement: '[REDACTED]' },
  { pattern: /\bAIza[0-9A-Za-z_-]{20,}\b/g, replacement: '[REDACTED]' },
  { pattern: /\b(?:gho|ghp|ghu|ghs)_[A-Za-z0-9]{20,}\b/g, replacement: '[REDACTED]' },
  { pattern: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, replacement: '[REDACTED]' },
];

export function redactSecrets(input: string, extraSecrets: readonly string[] = []): string {
  let sanitized = input;

  for (const secret of extraSecrets) {
    if (secret.length >= 6) {
      sanitized = sanitized.split(secret).join('[REDACTED]');
    }
  }

  for (const { pattern, replacement } of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, replacement);
  }

  return sanitized;
}

export function redactError(error: unknown, extraSecrets: readonly string[] = []): string {
  const message = error instanceof Error ? error.message : String(error);
  return redactSecrets(message, extraSecrets);
}

import type { QualityFinding } from '../contracts/index.js';

export interface SlopHit {
  finding: QualityFinding;
  penalty: number;
}

const BANNED_OPENING_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'Di era digital saat ini', regex: /\bdi era digital saat ini\b/i },
  { label: 'Di tengah pesatnya perkembangan', regex: /\bdi tengah pesatnya perkembangan\b/i },
  { label: 'Tahukah kamu?', regex: /^\s*tahukah kamu\??/i },
  { label: 'Mari kita selami', regex: /\bmari kita selami\b/i },
  { label: 'Tidak dapat dipungkiri bahwa', regex: /\btidak dapat dipungkiri bahwa\b/i },
  { label: 'Dalam artikel ini, kita akan membahas', regex: /\bdalam artikel ini,?\s+kita akan membahas\b/i },
  { label: 'Bukan lagi rahasia', regex: /\bbukan lagi rahasia\b/i },
  { label: "Let's dive in", regex: /\blet'?s dive in(?:to)?\b/i },
  { label: 'Without further ado', regex: /\bwithout further ado\b/i },
];

const BANNED_BODY_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'Kesimpulannya,', regex: /\bkesimpulannya,/i },
  { label: 'Game changer', regex: /\bgame[- ]changer\b/i },
  { label: 'Revolutionary', regex: /\brevolutionary\b/i },
  { label: 'Unlock the power of', regex: /\bunlock the power of\b/i },
  { label: 'Dive deep into', regex: /\bdive deep into\b/i },
  { label: 'Seamless experience', regex: /\bseamless experience\b/i },
  { label: 'Delve into', regex: /\bdelve into\b/i },
  { label: 'Cutting-edge', regex: /\bcutting[- ]edge\b/i },
  { label: 'A testament to', regex: /\ba testament to\b/i },
];

const HEADING_EMOJI_RE = /^#{2,6}\s+[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

function extractOpeningSnippet(text: string): string {
  const paragraphs = text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && !p.startsWith('#'));
  return paragraphs[0] ?? text.slice(0, 240);
}

export function scanAntiSlop(
  text: string,
  target: 'brief' | 'webtrah-blog' | 'reelcraft-episode',
  pathLabel: string,
): SlopHit[] {
  const hits: SlopHit[] = [];
  const opening = extractOpeningSnippet(text);

  for (const { label, regex } of BANNED_OPENING_PATTERNS) {
    if (regex.test(opening)) {
      hits.push({
        penalty: 10,
        finding: {
          ruleId: 'EDIT-006',
          severity: 'warning',
          target,
          path: pathLabel,
          message: `Opening contains banned AI-slop phrase "${label}"`,
        },
      });
    }
  }

  for (const { label, regex } of BANNED_BODY_PATTERNS) {
    if (regex.test(text)) {
      hits.push({
        penalty: 5,
        finding: {
          ruleId: 'EDIT-006',
          severity: 'warning',
          target,
          path: pathLabel,
          message: `Copy contains banned AI-slop phrase "${label}"`,
        },
      });
    }
  }

  if (target === 'webtrah-blog') {
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i] ?? '';
      if (HEADING_EMOJI_RE.test(line)) {
        hits.push({
          penalty: 5,
          finding: {
            ruleId: 'EDIT-006',
            severity: 'warning',
            target,
            path: `${pathLabel}:line-${i + 1}`,
            message: 'Avoid decorative emojis leading Markdown headings',
          },
        });
      }
    }
  }

  return hits;
}

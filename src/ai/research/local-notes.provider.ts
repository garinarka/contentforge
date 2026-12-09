import fs from 'node:fs';
import type { ClaimRecord, ContentBrief } from '../../contracts/index.js';
import type { ResearchNote, ResearchProvider } from '../types.js';

const URL_RE = /https?:\/\/[^\s)>]+/i;

export class LocalNotesResearchProvider implements ResearchProvider {
  readonly id = 'local-notes';

  isConfigured(_env: NodeJS.ProcessEnv): boolean {
    return true;
  }

  async gather(query: string, context?: { notesPath?: string }): Promise<ResearchNote[]> {
    const notesPath = context?.notesPath;
    if (!notesPath || !fs.existsSync(notesPath)) {
      return [];
    }

    const content = fs.readFileSync(notesPath, 'utf8');
    const lines = content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('#'));

    const notes: ResearchNote[] = [];
    for (const line of lines) {
      const cleaned = line.replace(/^[-*+]\s+/, '').trim();
      if (!cleaned) {
        continue;
      }
      const urlMatch = URL_RE.exec(cleaned);
      const url = urlMatch ? urlMatch[0] : null;
      notes.push({
        title: query.trim() || 'Local Research Note',
        url,
        snippet: cleaned.slice(0, 500),
        sourceType: 'unverified-note',
      });
    }

    return notes;
  }
}

// Appends candidate research notes as unverified claims so FACT-001 human verification is never bypassed.
export function ingestResearchNotesIntoBrief(
  brief: ContentBrief,
  notes: readonly ResearchNote[],
  category: ClaimRecord['category'] = 'historical-cultural',
): ContentBrief {
  const existingStatements = new Set(
    brief.claims.map((claim) => claim.statement.toLowerCase().trim()),
  );
  const nextClaims: ClaimRecord[] = [...brief.claims];
  let nextIdx = brief.claims.length + 1;

  for (const note of notes) {
    const statement = note.snippet.replace(/\u2014/g, '-').trim();
    if (statement.length < 5 || existingStatements.has(statement.toLowerCase())) {
      continue;
    }

    const candidateId = `claim-${String(nextIdx).padStart(2, '0')}`;
    nextIdx += 1;
    existingStatements.add(statement.toLowerCase());

    nextClaims.push({
      id: candidateId,
      category,
      statement: statement.slice(0, 600),
      sourceType: note.sourceType,
      sourceRef: note.url,
      verified: false,
      verifiedBy: null,
      verifiedAt: null,
    });
  }

  return {
    ...brief,
    claims: nextClaims,
  };
}

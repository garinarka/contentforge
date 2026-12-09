import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  LocalNotesResearchProvider,
  buildContextPacket,
  extractJsonFromText,
  formatContextPacketMarkdown,
  generateValidatedJson,
  getLlmProvider,
  ingestResearchNotesIntoBrief,
  listLlmProviders,
} from '../src/ai/index.js';
import type { ContentBrief } from '../src/contracts/index.js';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function makeBrief(): ContentBrief {
  return {
    schemaVersion: '1.0',
    id: '2026-12-uji-ai',
    clusterId: 'webtrah-kekerabatan',
    intent: 'heritage-education',
    targets: ['webtrah-blog'],
    language: 'id',
    primaryKeyword: 'catatan arsip keluarga',
    secondaryKeywords: [],
    audiencePersona: 'Keluarga Indonesia',
    coreThesis: 'Catatan keluarga yang rapi menjaga riwayat leluhur tetap utuh.',
    claims: [
      {
        id: 'claim-01',
        category: 'historical-cultural',
        statement: 'Pencatatan tahun perkiraan membantu menghindari tanggal palsu.',
        sourceType: 'webtrah-internal-doc',
        sourceRef: 'webtrah:README.md',
        verified: true,
        verifiedBy: 'garin',
        verifiedAt: '2026-12-09T00:00:00Z',
      },
    ],
    webtrahPlan: {
      category: 'panduan-silsilah',
      desiredWordCount: 900,
      internalLinkTargets: ['/panduan'],
      includeFaq: false,
    },
  };
}

describe('Hybrid AI context packets, research notes, and BYOK adapters', () => {
  it('gathers local-notes and ingests candidate claims strictly as verified=false', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-notes-'));
    tempDirs.push(dir);
    const notesPath = path.join(dir, 'notes.md');
    fs.writeFileSync(
      notesPath,
      '# Catatan\n- Sumber referensi UU PDP https://example.invalid/uu-pdp\n- Catatan internal tanpa tautan\n',
      'utf8',
    );

    const provider = new LocalNotesResearchProvider();
    expect(provider.isConfigured({})).toBe(true);

    const notes = await provider.gather('uu pdp keluarga', { notesPath });
    expect(notes).toHaveLength(2);
    expect(notes[0]?.url).toBe('https://example.invalid/uu-pdp');

    const enriched = ingestResearchNotesIntoBrief(makeBrief(), notes, 'legal-privacy');
    expect(enriched.claims).toHaveLength(3);
    expect(enriched.claims[1]?.verified).toBe(false);
    expect(enriched.claims[2]?.verified).toBe(false);

    const packet1 = buildContextPacket({ brief: enriched, researchNotes: notes });
    const packet2 = buildContextPacket({ brief: enriched, researchNotes: notes });
    expect(packet1).toEqual(packet2);
    expect(formatContextPacketMarkdown(packet1)).toContain('UNVERIFIED');
  });

  it('supports all 4 BYOK providers with mocked fetch, 1-retry Zod repair, and secret redaction', async () => {
    expect(listLlmProviders()).toEqual(['gemini', 'openai', 'anthropic', 'openrouter']);

    const geminiKey = ['AIza', 'SyMockKeyForTesting1234567890'].join('');
    const openaiKey = ['sk', 'mockopenai1234567890abcdef'].join('-');
    const anthropicKey = ['sk', 'ant', 'mockanthropic1234567890'].join('-');
    const openrouterKey = ['sk', 'or', 'v1', 'mockopenrouter1234567890'].join('-');

    const OutputSchema = z.object({ title: z.string().min(5) });

    let callCount = 0;
    const geminiAdapter = getLlmProvider('gemini');
    expect(geminiAdapter.isConfigured({})).toBe(false);
    expect(geminiAdapter.isConfigured({ GEMINI_API_KEY: geminiKey })).toBe(true);

    const repaired = await generateValidatedJson({
      adapter: geminiAdapter,
      schema: OutputSchema,
      env: { GEMINI_API_KEY: geminiKey },
      request: {
        systemPrompt: 'Return JSON',
        userPrompt: 'Generate title',
        responseFormat: 'json',
      },
      fetchImpl: async () => {
        callCount += 1;
        const text =
          callCount === 1
            ? '```json\n{"title":"no"}\n```'
            : '```json\n{"title":"Judul Valid Arsip Keluarga"}\n```';
        return new Response(
          JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }),
          { status: 200 },
        );
      },
    });
    expect(repaired.attempts).toBe(2);
    expect(repaired.data.title).toBe('Judul Valid Arsip Keluarga');

    const openaiRes = await getLlmProvider('openai').generate(
      { systemPrompt: 'sys', userPrompt: 'usr', responseFormat: 'json' },
      {
        env: { OPENAI_API_KEY: openaiKey },
        fetchImpl: async () =>
          new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), {
            status: 200,
          }),
      },
    );
    expect(extractJsonFromText(openaiRes.rawText)).toBe('{"ok":true}');

    const anthropicRes = await getLlmProvider('anthropic').generate(
      { systemPrompt: 'sys', userPrompt: 'usr', responseFormat: 'json' },
      {
        env: { ANTHROPIC_API_KEY: anthropicKey },
        fetchImpl: async () =>
          new Response(JSON.stringify({ content: [{ type: 'text', text: '{"ok":true}' }] }), {
            status: 200,
          }),
      },
    );
    expect(anthropicRes.rawText).toBe('{"ok":true}');

    const openrouterRes = await getLlmProvider('openrouter').generate(
      { systemPrompt: 'sys', userPrompt: 'usr', responseFormat: 'json' },
      {
        env: { OPENROUTER_API_KEY: openrouterKey },
        fetchImpl: async () =>
          new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), {
            status: 200,
          }),
      },
    );
    expect(openrouterRes.rawText).toBe('{"ok":true}');

    await expect(
      geminiAdapter.generate(
        { systemPrompt: 'sys', userPrompt: 'usr', responseFormat: 'json' },
        {
          env: { GEMINI_API_KEY: geminiKey },
          fetchImpl: async () => new Response(`Invalid key ${geminiKey}`, { status: 403 }),
        },
      ),
    ).rejects.not.toThrow(geminiKey);
  });
});

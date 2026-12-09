import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { WebtrahArticle } from '../src/contracts/index.js';
import {
  buildWebtrahJsonLd,
  pushWebtrahDraft,
  validateWebtrahJsonLd,
  writeWebtrahBundle,
} from '../src/adapters/webtrah/index.js';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function makeArticle(): WebtrahArticle {
  return {
    schemaVersion: '1.0',
    briefId: '2026-12-kekerabatan-nusantara',
    slug: 'istilah-kekerabatan-jawa-buyut-canggah',
    status: 'draft',
    language: 'id-ID',
    title: 'Urutan Istilah Kekerabatan Jawa: Dari Buyut hingga Gropak Senthe',
    excerpt: 'Panduan lengkap memahami 10 tingkat generasi silsilah Jawa agar arsip Trah keluarga tetap akurat.',
    category: 'panduan-silsilah',
    tags: ['silsilah-jawa', 'trah'],
    author: { name: 'Tim Editorial Webtrah', role: 'Redaksi Arsip Keluarga' },
    seo: {
      seoTitle: 'Istilah Kekerabatan Jawa: Buyut, Canggah & Wareng',
      metaDescription:
        'Pelajari urutan 10 generasi silsilah Jawa dari Buyut, Canggah, hingga Gropak Senthe beserta panduan mencatat arsip Trah keluarga.',
      primaryKeyword: 'istilah kekerabatan jawa buyut canggah',
      secondaryKeywords: ['urutan generasi silsilah jawa'],
      canonicalPath: '/blog/istilah-kekerabatan-jawa-buyut-canggah',
    },
    featuredImage: {
      altText: 'Diagram urutan generasi silsilah keluarga Nusantara bergaya arsip hangat',
      promptBrief: 'Warm archival botanical diagram of Nusantara family lineage on alabaster paper',
    },
    bodyMarkdown:
      '## Mengapa Urutan Generasi Sering Tertukar?\n\nCatatan lisan sering membuat Buyut dan Canggah tertukar.\n\n## Cara Mencatat Arsip Trah\n\nGunakan catatan tanggal historis yang jujur atas ketidakpastian tahun.',
    faqItems: [
      {
        question: 'Apa beda Canggah dan Wareng?',
        answer: 'Canggah adalah generasi keempat, sedangkan Wareng adalah generasi kelima.',
      },
    ],
    internalLinks: [
      {
        path: '/panduan',
        anchorText: 'Panduan Kekerabatan Nusantara Webtrah',
        reason: 'Referensi interaktif tingkat kekerabatan',
      },
    ],
    readingTimeMin: 6,
    claimIds: ['claim-01'],
  };
}

describe('Webtrah Blog Adapter & Draft-Only Push', () => {
  it('writes complete Webtrah bundle with draft YAML frontmatter and valid Schema.org JSON-LD', () => {
    const outRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-webtrah-'));
    tempDirs.push(outRoot);
    const article = makeArticle();

    const bundle = writeWebtrahBundle({
      article,
      outRootDir: outRoot,
      contentHash: '0123456789abcdef0123456789abcdef',
      approval: {
        approvalId: 'appr-01',
        reviewer: 'garin',
        decidedAt: '2026-12-09T09:00:00Z',
      },
    });

    const md = fs.readFileSync(bundle.articleMarkdownPath, 'utf8');
    expect(md).toContain('status: "draft"');
    expect(md).toContain('publishedAt: null');
    expect(md).toContain('canonicalPath: "/blog/istilah-kekerabatan-jawa-buyut-canggah"');
    expect(fs.existsSync(bundle.articleJsonPath)).toBe(true);
    expect(fs.existsSync(bundle.seoSchemaPath)).toBe(true);
    expect(fs.existsSync(bundle.internalLinksPath)).toBe(true);
    expect(fs.existsSync(bundle.exportManifestPath)).toBe(true);

    const jsonLd = buildWebtrahJsonLd(article);
    expect(validateWebtrahJsonLd(article, jsonLd)).toEqual([]);
    expect(jsonLd['@graph'].some((n) => n['@type'] === 'FAQPage')).toBe(true);
  });

  it('supports zero-network dry-run preview and enforces status=draft + token redaction on live HTTP push', async () => {
    const article = makeArticle();
    const dummyToken = ['webtrah', 'secret', 'bearer', 'token998877'].join('_');

    let called = false;
    const dryResult = await pushWebtrahDraft({
      article,
      contentHash: '0123456789abcdef0123456789abcdef',
      approvalAudit: {
        approvalId: 'appr-01',
        reviewer: 'garin',
        decidedAt: '2026-12-09T09:00:00Z',
      },
      dryRun: true,
      config: {
        apiUrl: 'https://webtrah.test/api/v1/internal/blog-drafts',
        apiToken: dummyToken,
      },
      fetchImpl: async () => {
        called = true;
        return new Response('{}', { status: 201 });
      },
    });

    expect(called).toBe(false);
    expect(dryResult.dryRun).toBe(true);
    expect(dryResult.statusLockedToDraft).toBe(true);
    expect(dryResult.previewHeaders?.Authorization).toBe('Bearer [REDACTED]');

    let capturedStatus = '';
    let capturedIdempotencyKey = '';
    const liveResult = await pushWebtrahDraft({
      article,
      contentHash: '0123456789abcdef0123456789abcdef',
      approvalAudit: {
        approvalId: 'appr-01',
        reviewer: 'garin',
        decidedAt: '2026-12-09T09:00:00Z',
      },
      dryRun: false,
      config: {
        apiUrl: 'https://webtrah.test/api/v1/internal/blog-drafts',
        apiToken: dummyToken,
      },
      fetchImpl: async (_url, init) => {
        const headers = init?.headers as Record<string, string>;
        capturedIdempotencyKey = headers['Idempotency-Key'] ?? '';
        const parsed = JSON.parse(String(init?.body)) as { article?: { status?: string } };
        capturedStatus = parsed.article?.status ?? '';
        return new Response(JSON.stringify({ id: 42, status: 'draft' }), { status: 201 });
      },
    });

    expect(liveResult.httpStatus).toBe(201);
    expect(capturedIdempotencyKey).toBe('cf-2026-12-kekerabatan-nusantara-0123456789abcdef');
    expect(capturedStatus).toBe('draft');

    await expect(
      pushWebtrahDraft({
        article,
        contentHash: '0123456789abcdef0123456789abcdef',
        approvalAudit: {
          approvalId: 'appr-01',
          reviewer: 'garin',
          decidedAt: '2026-12-09T09:00:00Z',
        },
        dryRun: false,
        config: {
          apiUrl: 'https://webtrah.test/api/v1/internal/blog-drafts',
          apiToken: dummyToken,
        },
        fetchImpl: async () =>
          new Response(`Unauthorized with Bearer ${dummyToken}`, { status: 401 }),
      }),
    ).rejects.not.toThrow(dummyToken);
  });
});

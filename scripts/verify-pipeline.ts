import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runCli } from '../src/cli/runner.js';

const REPO_ROOT = process.cwd();
const SAMPLE_CASCADE_DIR = path.join(
  REPO_ROOT,
  'content',
  'samples',
  '2026-12-kekerabatan-nusantara-cascade',
);

function assertCode(actual: number, expected: number, step: string, logs: string[]): void {
  if (actual !== expected) {
    throw new Error(
      `Pipeline smoke step "${step}" exited with ${actual} (expected ${expected}):\n${logs.join('\n')}`,
    );
  }
}

async function main(): Promise<void> {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-smoke-'));
  const dbPath = path.join(tempRoot, 'smoke.sqlite');
  const outDir = path.join(tempRoot, 'out');
  const mockReelcraftRoot = path.join(tempRoot, 'mock-reelcraft');
  const briefWorkDir = path.join(tempRoot, 'brief-copy');

  fs.mkdirSync(mockReelcraftRoot, { recursive: true });
  fs.cpSync(SAMPLE_CASCADE_DIR, briefWorkDir, { recursive: true });

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    CONTENTFORGE_DB_PATH: dbPath,
    REELCRAFT_ROOT: mockReelcraftRoot,
    WEBTRAH_BLOG_API_URL: 'https://webtrah.test/api/v1/internal/blog-drafts',
    WEBTRAH_BLOG_API_TOKEN: ['smoke', 'bearer', 'token', '123456'].join('_'),
  };

  const runStep = async (args: string[]): Promise<{ code: number; logs: string[] }> => {
    const logs: string[] = [];
    const code = await runCli(args, {
      cwd: tempRoot,
      env,
      stdout: (line) => logs.push(line),
      stderr: (line) => logs.push(line),
    });
    return { code, logs };
  };

  try {
    const initRes = await runStep(['init', '--json']);
    assertCode(initRes.code, 0, 'init', initRes.logs);

    const clusterRes = await runStep([
      'cluster:add',
      '--id=webtrah-kekerabatan-nusantara',
      '--product=shared',
      '--name=Kekerabatan Nusantara',
      '--pillar=istilah kekerabatan jawa',
      '--json',
    ]);
    assertCode(clusterRes.code, 0, 'cluster:add', clusterRes.logs);

    const syncRes = await runStep([
      'brief:sync',
      '--id=2026-12-kekerabatan-nusantara-cascade',
      `--brief-dir=${briefWorkDir}`,
      '--json',
    ]);
    assertCode(syncRes.code, 0, 'brief:sync', syncRes.logs);

    const packetRes = await runStep([
      'packet',
      '--id=2026-12-kekerabatan-nusantara-cascade',
      `--brief-dir=${briefWorkDir}`,
      '--format=json',
    ]);
    assertCode(packetRes.code, 0, 'packet', packetRes.logs);

    const qaRes = await runStep([
      'qa',
      '--id=2026-12-kekerabatan-nusantara-cascade',
      `--brief-dir=${briefWorkDir}`,
      '--json',
    ]);
    assertCode(qaRes.code, 0, 'qa', qaRes.logs);

    const blockedExport = await runStep([
      'export',
      '--id=2026-12-kekerabatan-nusantara-cascade',
      `--brief-dir=${briefWorkDir}`,
      `--out-dir=${outDir}`,
      '--json',
    ]);
    assertCode(blockedExport.code, 1, 'unapproved-export-must-block', blockedExport.logs);

    const approveRes = await runStep([
      'approve',
      '--id=2026-12-kekerabatan-nusantara-cascade',
      '--reviewer=smoke-verifier',
      '--notes=Verified cascade smoke test',
      '--json',
    ]);
    assertCode(approveRes.code, 0, 'approve', approveRes.logs);

    const dryRunPush = await runStep([
      'export',
      '--id=2026-12-kekerabatan-nusantara-cascade',
      `--brief-dir=${briefWorkDir}`,
      `--out-dir=${outDir}`,
      '--push-webtrah',
      '--dry-run',
      '--json',
    ]);
    assertCode(dryRunPush.code, 0, 'export-dry-run-push', dryRunPush.logs);

    const liveExport = await runStep([
      'export',
      '--id=2026-12-kekerabatan-nusantara-cascade',
      `--brief-dir=${briefWorkDir}`,
      `--out-dir=${outDir}`,
      '--handoff-reelcraft',
      '--json',
    ]);
    assertCode(liveExport.code, 0, 'export-live', liveExport.logs);

    const expectedFiles = [
      path.join(outDir, 'webtrah', 'istilah-kekerabatan-jawa-buyut-canggah-wareng', 'article.md'),
      path.join(outDir, 'webtrah', 'istilah-kekerabatan-jawa-buyut-canggah-wareng', 'article.json'),
      path.join(outDir, 'webtrah', 'istilah-kekerabatan-jawa-buyut-canggah-wareng', 'seo-schema.json'),
      path.join(outDir, 'webtrah', 'istilah-kekerabatan-jawa-buyut-canggah-wareng', 'internal-links.json'),
      path.join(outDir, 'reelcraft', '2026-12-urutan-buyut-canggah', 'episode.json'),
      path.join(outDir, 'reelcraft', '2026-12-urutan-buyut-canggah', 'voiceover-script.md'),
      path.join(outDir, 'reelcraft', '2026-12-urutan-buyut-canggah', 'social-captions.md'),
      path.join(outDir, 'reelcraft', '2026-12-urutan-buyut-canggah', 'handoff-manifest.json'),
      path.join(mockReelcraftRoot, 'content', 'episodes', '2026-12-urutan-buyut-canggah', 'episode.json'),
      path.join(mockReelcraftRoot, 'content', 'episodes', '2026-12-urutan-buyut-canggah', 'assets'),
    ];

    for (const filePath of expectedFiles) {
      if (!fs.existsSync(filePath)) {
        throw new Error(`Expected smoke output missing: ${filePath}`);
      }
    }

    console.log(
      `Pipeline smoke verification PASSED (${expectedFiles.length} output artifacts + approval gate verified).`,
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

void main();

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCli } from '../src/cli/runner.js';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('unified cf CLI end-to-end workflow', () => {
  it('executes init, cluster, brief:new, packet, qa, approval gate, export, calendar, and mark-published', async () => {
    const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-cli-e2e-'));
    tempDirs.push(workRoot);

    const dbPath = path.join(workRoot, 'workspace', 'test.sqlite');
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      CONTENTFORGE_DB_PATH: dbPath,
    };

    const exec = async (args: string[]) => {
      const stdout: string[] = [];
      const stderr: string[] = [];
      const code = await runCli(args, {
        cwd: workRoot,
        env,
        stdout: (line) => stdout.push(line),
        stderr: (line) => stderr.push(line),
      });
      return { code, stdout: stdout.join('\n'), stderr: stderr.join('\n') };
    };

    expect((await exec(['init', '--json'])).code).toBe(0);

    const addCluster = await exec([
      'cluster:add',
      '--id=reelcraft-audio-200k',
      '--product=reelcraft',
      '--name=Audio Gadget 200k',
      '--pillar=perbandingan tws 200 ribuan',
      '--json',
    ]);
    expect(addCluster.code).toBe(0);

    const newBrief = await exec([
      'brief:new',
      '--id=2026-12-tws-200k-affiliate-pack',
      '--cluster=reelcraft-audio-200k',
      '--intent=affiliate-comparison',
      '--targets=reelcraft-episode',
      '--keyword=perbandingan tws 200 ribuan baterai awet',
      '--scheduled=2026-12-20',
      '--json',
    ]);
    expect(newBrief.code).toBe(0);

    // Copy verified sample fixture into workspace brief folder to simulate Agent-Driven drafting.
    const sampleRoot = path.resolve(
      process.cwd(),
      'content',
      'samples',
      '2026-12-tws-200k-affiliate-pack',
    );
    const briefDir = path.join(workRoot, 'workspace', 'briefs', '2026-12-tws-200k-affiliate-pack');
    fs.cpSync(sampleRoot, briefDir, { recursive: true });

    const briefJsonPath = path.join(briefDir, 'brief.json');
    const briefObj = JSON.parse(fs.readFileSync(briefJsonPath, 'utf8')) as { clusterId: string };
    briefObj.clusterId = 'reelcraft-audio-200k';
    fs.writeFileSync(briefJsonPath, `${JSON.stringify(briefObj, null, 2)}\n`, 'utf8');

    const packetRes = await exec([
      'packet',
      '--id=2026-12-tws-200k-affiliate-pack',
      '--format=json',
    ]);
    expect(packetRes.code).toBe(0);
    expect(JSON.parse(packetRes.stdout).brief.id).toBe('2026-12-tws-200k-affiliate-pack');

    const qaRes = await exec(['qa', '--id=2026-12-tws-200k-affiliate-pack', '--json']);
    expect(qaRes.code).toBe(0);
    expect(JSON.parse(qaRes.stdout).passed).toBe(true);

    const blockedExport = await exec(['export', '--id=2026-12-tws-200k-affiliate-pack', '--json']);
    expect(blockedExport.code).toBe(1);

    const approveRes = await exec([
      'approve',
      '--id=2026-12-tws-200k-affiliate-pack',
      '--reviewer=garin',
      '--json',
    ]);
    expect(approveRes.code).toBe(0);

    const exportRes = await exec(['export', '--id=2026-12-tws-200k-affiliate-pack', '--json']);
    expect(exportRes.code).toBe(0);
    expect(
      fs.existsSync(path.join(workRoot, 'out', 'reelcraft', '2026-12-tws-200k-compare', 'episode.json')),
    ).toBe(true);

    const pubRes = await exec([
      'mark-published',
      '--id=2026-12-tws-200k-affiliate-pack',
      '--url=https://tiktok.com/@creator/video/123456',
      '--json',
    ]);
    expect(pubRes.code).toBe(0);

    const calRes = await exec(['calendar', '--json']);
    expect(calRes.code).toBe(0);
    expect(JSON.parse(calRes.stdout).calendar[0].status).toBe('PUBLISHED');

    const dupCheck = await exec([
      'cluster:check',
      '--keyword=perbandingan tws 200 ribuan baterai awet',
      '--targets=reelcraft-episode',
      '--json',
    ]);
    expect(dupCheck.code).toBe(1);
  });
});

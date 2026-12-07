import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PathContainmentError,
  assertWithinRoot,
  redactError,
  redactSecrets,
  resolveSafeChildPath,
} from '../src/security/index.js';

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('path containment guard', () => {
  it('resolves valid nested non-existent child paths within allowed root', () => {
    const root = createTempDir('cf-root-');
    const resolved = resolveSafeChildPath(root, 'episodes', '2026-12-test-slug', 'episode.json');
    expect(resolved).toBe(path.join(fs.realpathSync(root), 'episodes', '2026-12-test-slug', 'episode.json'));
  });

  it('rejects relative parent traversal, absolute child segments, and null bytes', () => {
    const root = createTempDir('cf-root-');

    expect(() => resolveSafeChildPath(root, '../secret.env')).toThrow(PathContainmentError);
    expect(() => resolveSafeChildPath(root, 'nested/../../etc/passwd')).toThrow(PathContainmentError);
    expect(() => resolveSafeChildPath(root, '/etc/passwd')).toThrow(PathContainmentError);
    expect(() => resolveSafeChildPath(root, 'bad\0name')).toThrow(PathContainmentError);
    expect(() => assertWithinRoot(root, '../../.env')).toThrow(PathContainmentError);
  });

  it('blocks symlink escapes pointing outside allowed root', () => {
    const root = createTempDir('cf-root-');
    const outside = createTempDir('cf-outside-');
    const linkPath = path.join(root, 'escape-link');
    fs.symlinkSync(outside, linkPath, 'dir');

    expect(() => assertWithinRoot(root, 'escape-link/episode.json')).toThrow(PathContainmentError);
    expect(() => resolveSafeChildPath(root, 'escape-link', 'episode.json')).toThrow(PathContainmentError);
  });
});

describe('secret redaction helper', () => {
  it('scrubs bearer headers, query keys, provider key prefixes, and explicit extra secrets', () => {
    const anthropicKey = ['sk', 'ant', 'dummy1234567890abcdef'].join('-');
    const googleKey = ['AIza', 'SyDummyKeyValue1234567890abcd'].join('');
    const bearerToken = ['live', 'bearer', 'token', '987654321'].join('_');
    const customToken = 'custom-secret-value-42';

    const raw = [
      `Authorization: Bearer ${bearerToken}`,
      `x-api-key: ${anthropicKey}`,
      `https://example.test/v1?key=${googleKey}&model=flash`,
      `custom=${customToken}`,
    ].join('\n');

    const cleaned = redactSecrets(raw, [customToken]);
    expect(cleaned).not.toContain(bearerToken);
    expect(cleaned).not.toContain(anthropicKey);
    expect(cleaned).not.toContain(googleKey);
    expect(cleaned).not.toContain(customToken);
    expect(cleaned).toContain('Bearer [REDACTED]');
    expect(cleaned).toContain('?key=[REDACTED]&model=flash');
  });

  it('redacts Error instances cleanly', () => {
    const openAiKey = ['sk', 'abcdefghijklmnopqrstuvwxyz123456'].join('-');
    const err = new Error(`Upstream failure with key ${openAiKey}`);
    const message = redactError(err);
    expect(message).not.toContain(openAiKey);
    expect(message).toContain('[REDACTED]');
  });
});

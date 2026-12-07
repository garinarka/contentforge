import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = process.cwd();
const EM_DASH = '\u2014';

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'out',
  'workspace',
  'coverage',
]);

const SCANNED_EXTENSIONS = new Set([
  '.md',
  '.ts',
  '.mts',
  '.mjs',
  '.js',
  '.cjs',
  '.json',
  '.yml',
  '.yaml',
  '.sql',
  '.sh',
]);

const FORBIDDEN_TRACKED_PATTERNS: ReadonlyArray<RegExp> = [
  /^\.env$/,
  /^\.env\.local$/,
  /^\.env\..+\.local$/,
  /^workspace\//,
  /\.sqlite(?:-wal|-shm)?$/,
];

const SECRET_LEAK_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'Anthropic API key', regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { label: 'OpenRouter API key', regex: /\bsk-or-v1-[A-Za-z0-9_-]{20,}\b/ },
  { label: 'OpenAI API key', regex: /\bsk-[A-Za-z0-9]{24,}\b/ },
  { label: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{30,}\b/ },
  { label: 'GitHub OAuth/PAT token', regex: /\b(?:gho|ghp|ghu|ghs)_[A-Za-z0-9]{20,}\b/ },
  { label: 'Private key header', regex: /-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----/ },
];

function collectFiles(dir: string, out: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (SCANNED_EXTENSIONS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
}

function getTrackedFiles(): string[] {
  try {
    const raw = execFileSync('git', ['ls-files'], { cwd: REPO_ROOT, encoding: 'utf8' });
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function main(): void {
  const failures: string[] = [];

  for (const tracked of getTrackedFiles()) {
    for (const forbidden of FORBIDDEN_TRACKED_PATTERNS) {
      if (forbidden.test(tracked)) {
        failures.push(`Forbidden file tracked in Git: ${tracked}`);
      }
    }
  }

  const files: string[] = [];
  collectFiles(REPO_ROOT, files);

  for (const file of files) {
    const rel = path.relative(REPO_ROOT, file);
    const content = fs.readFileSync(file, 'utf8');

    if (content.includes(EM_DASH)) {
      failures.push(`Forbidden em dash (\\u2014) found in ${rel}`);
    }

    for (const { label, regex } of SECRET_LEAK_PATTERNS) {
      if (regex.test(content)) {
        failures.push(`Potential secret leak (${label}) found in ${rel}`);
      }
    }
  }

  if (failures.length > 0) {
    console.error('Hygiene verification FAILED:');
    for (const failure of failures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }

  console.log(`Hygiene verification PASSED (${files.length} files scanned, 0 em dashes, 0 leaks).`);
}

main();

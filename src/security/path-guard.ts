import fs from 'node:fs';
import path from 'node:path';

export class PathContainmentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PathContainmentError';
  }
}

function isInsideRoot(rootDir: string, candidatePath: string): boolean {
  const rel = path.relative(rootDir, candidatePath);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function findDeepestExistingPrefix(targetPath: string): { existing: string; tail: string[] } {
  let current = targetPath;
  const tail: string[] = [];

  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    tail.unshift(path.basename(current));
    current = parent;
  }

  return { existing: current, tail };
}

// Resolves candidatePath against rootDir and rejects traversal or symlink escapes.
export function assertWithinRoot(rootDir: string, candidatePath: string): string {
  if (!rootDir || rootDir.includes('\0')) {
    throw new PathContainmentError('Root directory must be a non-empty valid path');
  }
  if (!candidatePath || candidatePath.includes('\0')) {
    throw new PathContainmentError('Candidate path must be a non-empty valid path');
  }

  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(resolvedRoot) || !fs.statSync(resolvedRoot).isDirectory()) {
    throw new PathContainmentError(`Allowed root directory does not exist: ${resolvedRoot}`);
  }

  const realRoot = fs.realpathSync(resolvedRoot);
  const resolvedCandidate = path.resolve(realRoot, candidatePath);

  if (!isInsideRoot(realRoot, resolvedCandidate)) {
    throw new PathContainmentError(`Path escapes allowed root: ${candidatePath}`);
  }

  const { existing, tail } = findDeepestExistingPrefix(resolvedCandidate);
  const realExisting = fs.realpathSync(existing);

  if (!isInsideRoot(realRoot, realExisting)) {
    throw new PathContainmentError(`Symlink target escapes allowed root: ${candidatePath}`);
  }

  for (const segment of tail) {
    if (!segment || segment === '.' || segment === '..' || segment.includes('\0')) {
      throw new PathContainmentError(`Invalid path segment "${segment}" in ${candidatePath}`);
    }
  }

  const finalPath = tail.length > 0 ? path.join(realExisting, ...tail) : realExisting;
  if (!isInsideRoot(realRoot, finalPath)) {
    throw new PathContainmentError(`Resolved path escapes allowed root: ${candidatePath}`);
  }

  return finalPath;
}

export function resolveSafeChildPath(rootDir: string, ...segments: string[]): string {
  if (segments.length === 0) {
    throw new PathContainmentError('At least one child path segment is required');
  }

  for (const segment of segments) {
    if (!segment || segment.includes('\0')) {
      throw new PathContainmentError('Child path segment must be non-empty without null bytes');
    }
    if (path.isAbsolute(segment)) {
      throw new PathContainmentError(`Absolute child segment is forbidden: ${segment}`);
    }
    const parts = segment.split(/[\\/]+/);
    if (parts.some((part) => part === '..')) {
      throw new PathContainmentError(`Path traversal segment ".." is forbidden: ${segment}`);
    }
  }

  return assertWithinRoot(rootDir, path.join(...segments));
}

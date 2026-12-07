const EM_DASH = '\u2014';

export function findEmDashes(value: unknown, currentPath = ''): string[] {
  const hits: string[] = [];

  if (typeof value === 'string') {
    if (value.includes(EM_DASH)) {
      hits.push(currentPath || '<root>');
    }
    return hits;
  }

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const nextPath = currentPath ? `${currentPath}[${i}]` : `[${i}]`;
      hits.push(...findEmDashes(value[i], nextPath));
    }
    return hits;
  }

  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      const nextPath = currentPath ? `${currentPath}.${key}` : key;
      hits.push(...findEmDashes(nested, nextPath));
    }
  }

  return hits;
}

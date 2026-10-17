import type { ZodError } from 'zod';

export class CursorError extends Error {
  constructor(public readonly code: 'invalid_cursor' | 'stale_cursor') {
    super(code);
  }
}

type Cursor = {
  version: 1;
  scope: string;
  digest: string | null;
  key: readonly (string | number)[];
};

export function encodeCursor(
  scope: string,
  digest: string | null,
  key: readonly (string | number)[],
): string {
  return Buffer.from(JSON.stringify({ version: 1, scope, digest, key })).toString('base64url');
}

export function decodeCursor(
  value: string,
  scope: string,
  digest: string | null,
): readonly (string | number)[] {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new CursorError('invalid_cursor');
  let decoded: unknown;
  try {
    const buffer = Buffer.from(value, 'base64url');
    if (buffer.toString('base64url') !== value) throw new Error('noncanonical cursor');
    decoded = JSON.parse(buffer.toString('utf8'));
  } catch {
    throw new CursorError('invalid_cursor');
  }
  if (decoded === null || typeof decoded !== 'object' || Array.isArray(decoded)) {
    throw new CursorError('invalid_cursor');
  }
  const cursor = decoded as Partial<Cursor>;
  if (Object.keys(cursor).sort().join(',') !== 'digest,key,scope,version'
    || cursor.version !== 1 || typeof cursor.scope !== 'string'
    || (cursor.digest !== null && typeof cursor.digest !== 'string')
    || !Array.isArray(cursor.key)
    || cursor.key.some((part) => typeof part !== 'string'
      && (typeof part !== 'number' || !Number.isFinite(part)))) {
    throw new CursorError('invalid_cursor');
  }
  if (cursor.scope !== scope) throw new CursorError('invalid_cursor');
  if (cursor.digest !== digest) throw new CursorError('stale_cursor');
  return cursor.key;
}

const cursorFields = new Set<PropertyKey>(['cursor', 'partsCursor', 'buildsCursor']);

export function queryErrorCode(error: ZodError): 'invalid_cursor' | 'invalid_query' {
  const onlyCursor = error.issues.length > 0 && error.issues.every((issue) => cursorFields.has(issue.path[0] as PropertyKey));
  return onlyCursor ? 'invalid_cursor' : 'invalid_query';
}

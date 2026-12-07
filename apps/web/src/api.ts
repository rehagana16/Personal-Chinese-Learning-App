import type { z } from 'zod';

const unauthorizedListeners = new Set<() => void>();

export function subscribeUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export class ApiError extends Error {
  constructor(
    public readonly status: number | null,
    public readonly code: string,
  ) {
    super(code);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  options?: RequestInit,
): Promise<T> {
  const wasAborted = (error: unknown): boolean =>
    (error instanceof DOMException && error.name === 'AbortError') || options?.signal?.aborted === true;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch (error) {
    if (wasAborted(error)) throw error;
    throw new ApiError(null, 'network_error');
  }

  if (!response.ok) {
    let code = 'http_error';
    try {
      const body: unknown = await response.json();
      if (typeof body === 'object' && body !== null && 'error' in body
        && typeof body.error === 'string' && body.error.length > 0) {
        code = body.error;
      }
    } catch (error) {
      if (wasAborted(error)) throw error;
      // HTTP status remains authoritative when the server body is not JSON.
    }
    if (response.status === 401 && code === 'unauthorized') {
      for (const listener of unauthorizedListeners) listener();
    }
    throw new ApiError(response.status, code);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (wasAborted(error)) throw error;
    throw new ApiError(response.status, 'invalid_response');
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(response.status, 'invalid_response');
  return parsed.data;
}

/** A 409, or a 400 on a request that carried a cursor, means the cursor should be restarted. */
export function isCursorRejected(error: unknown, hadCursor: boolean): boolean {
  return error instanceof ApiError && (error.status === 409 || (error.status === 400 && hadCursor));
}

export function apiGet<T>(
  path: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  return request(path, schema, { signal });
}

export function apiPost<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<T> {
  return request(path, schema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

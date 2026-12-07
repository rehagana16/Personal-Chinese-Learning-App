import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { authLoginInputSchema } from '@app/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';

export const SESSION_COOKIE_NAME = 'chinese_app_session';
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
const MAX_FAILED_ATTEMPTS = 10;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

export interface AuthRouteDeps {
  password?: string;
  secret?: string;
  now?: () => Date;
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function deriveSigningKey(secret: string): Buffer {
  return createHmac('sha256', 'chinese-app-session-v1').update(secret, 'utf8').digest();
}

function signSessionToken(expiresAtMs: number, signingKey: Buffer): string {
  const payload = String(expiresAtMs);
  const sig = createHmac('sha256', signingKey).update(payload, 'utf8').digest('hex');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined, signingKey: Buffer, nowMs: number): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [expiresRaw, sigHex] = parts as [string, string];
  if (!/^[0-9]+$/.test(expiresRaw) || !/^[0-9a-f]{64}$/.test(sigHex)) return false;
  const expiresAtMs = Number(expiresRaw);
  if (!Number.isSafeInteger(expiresAtMs) || expiresAtMs <= nowMs) return false;
  const expected = createHmac('sha256', signingKey).update(expiresRaw, 'utf8').digest();
  const actual = Buffer.from(sigHex, 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) {
      return part.slice(eq + 1).trim();
    }
  }
  return undefined;
}

function isSecureRequest(request: FastifyRequest): boolean {
  if (request.protocol === 'https') return true;
  const forwarded = request.headers['x-forwarded-proto'];
  if (typeof forwarded === 'string' && forwarded.split(',')[0]?.trim().toLowerCase() === 'https') {
    return true;
  }
  return process.env.NODE_ENV === 'production';
}

function buildSessionCookie(value: string, maxAgeSeconds: number, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

function isPublicRoute(method: string, rawUrl: string): boolean {
  const pathname = rawUrl.split('?', 1)[0] ?? rawUrl;
  if (method === 'GET' && (pathname === '/health' || pathname === '/auth/status')) return true;
  if (method === 'POST' && (pathname === '/auth/login' || pathname === '/auth/logout')) return true;
  return false;
}

export function registerAuthRoutes(app: FastifyInstance, deps: AuthRouteDeps): void {
  const password = deps.password && deps.password.length > 0 ? deps.password : undefined;
  const clock = deps.now ?? (() => new Date());
  const expectedDigest = password ? sha256(password) : null;
  const signingKey = password ? deriveSigningKey(deps.secret && deps.secret.length > 0 ? deps.secret : password) : null;
  const failedAttempts: number[] = [];

  const isAuthenticated = (request: FastifyRequest): boolean => {
    if (!signingKey) return true;
    const token = readCookie(request.headers.cookie, SESSION_COOKIE_NAME);
    return verifySessionToken(token, signingKey, clock().getTime());
  };

  if (signingKey) {
    app.addHook('onRequest', async (request, reply) => {
      if (isPublicRoute(request.method, request.url)) return;
      if (isAuthenticated(request)) return;
      return reply.code(401).send({ error: 'unauthorized' });
    });
  }

  app.get('/auth/status', async (request, reply) => {
    return reply.send({
      enabled: signingKey !== null,
      authenticated: isAuthenticated(request),
    });
  });

  app.post('/auth/login', async (request, reply) => {
    if (!expectedDigest || !signingKey) {
      return reply.send({ authenticated: true });
    }

    const nowMs = clock().getTime();
    while (failedAttempts.length > 0 && nowMs - failedAttempts[0]! >= ATTEMPT_WINDOW_MS) {
      failedAttempts.shift();
    }
    if (failedAttempts.length >= MAX_FAILED_ATTEMPTS) {
      return reply.code(429).send({ error: 'too_many_attempts' });
    }

    const parsed = authLoginInputSchema.safeParse(request.body);
    if (!parsed.success) {
      failedAttempts.push(nowMs);
      return reply.code(401).send({ error: 'invalid_password' });
    }

    const submittedDigest = sha256(parsed.data.password);
    if (!timingSafeEqual(expectedDigest, submittedDigest)) {
      failedAttempts.push(nowMs);
      return reply.code(401).send({ error: 'invalid_password' });
    }

    failedAttempts.length = 0;
    const token = signSessionToken(nowMs + SESSION_TTL_MS, signingKey);
    reply.header('Set-Cookie', buildSessionCookie(token, SESSION_TTL_SECONDS, isSecureRequest(request)));
    return reply.send({ authenticated: true });
  });

  app.post('/auth/logout', async (request, reply) => {
    reply.header('Set-Cookie', buildSessionCookie('', 0, isSecureRequest(request)));
    return reply.send({ authenticated: false });
  });
}

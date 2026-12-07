import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { SESSION_COOKIE_NAME } from '../src/auth/routes.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

function extractCookiePair(setCookieHeader: string | string[] | undefined): string {
  const raw = Array.isArray(setCookieHeader) ? setCookieHeader[0] : setCookieHeader;
  if (!raw) throw new Error('Missing Set-Cookie header');
  return raw.split(';', 1)[0]!;
}

describe('auth routes and session gate', () => {
  it('stays disabled when authPassword is not configured', async () => {
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID });
    const status = await app.inject({ method: 'GET', url: '/auth/status' });
    const atoms = await app.inject({ method: 'GET', url: '/atoms' });

    expect(status.statusCode).toBe(200);
    expect(status.json()).toEqual({ enabled: false, authenticated: true });
    expect(atoms.statusCode).toBe(200);
    await app.close();
  });

  it('protects API and media routes while keeping health and auth routes reachable', async () => {
    let nowMs = Date.UTC(2026, 5, 1, 12, 0, 0);
    const app = buildApp({
      db: testDb,
      userId: DEFAULT_USER_ID,
      authPassword: 'secret-password-123',
      now: () => new Date(nowMs),
    });

    const health = await app.inject({ method: 'GET', url: '/health' });
    expect(health.statusCode).toBe(200);

    const statusBefore = await app.inject({ method: 'GET', url: '/auth/status' });
    expect(statusBefore.statusCode).toBe(200);
    expect(statusBefore.json()).toEqual({ enabled: true, authenticated: false });

    const blockedApi = await app.inject({ method: 'GET', url: '/atoms' });
    expect(blockedApi.statusCode).toBe(401);
    expect(blockedApi.json()).toEqual({ error: 'unauthorized' });

    const blockedMedia = await app.inject({ method: 'GET', url: '/media/dialogue:hsk3-mock:07' });
    expect(blockedMedia.statusCode).toBe(401);
    expect(blockedMedia.json()).toEqual({ error: 'unauthorized' });

    const badLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { password: 'wrong' },
    });
    expect(badLogin.statusCode).toBe(401);
    expect(badLogin.json()).toEqual({ error: 'invalid_password' });

    const goodLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      headers: { 'x-forwarded-proto': 'https' },
      payload: { password: 'secret-password-123' },
    });
    expect(goodLogin.statusCode).toBe(200);
    expect(goodLogin.json()).toEqual({ authenticated: true });

    const setCookie = String(goodLogin.headers['set-cookie']);
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie).toContain('Path=/');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Secure');

    const cookie = extractCookiePair(goodLogin.headers['set-cookie']);

    const statusAfter = await app.inject({
      method: 'GET',
      url: '/auth/status',
      headers: { cookie },
    });
    expect(statusAfter.json()).toEqual({ enabled: true, authenticated: true });

    const allowedApi = await app.inject({
      method: 'GET',
      url: '/atoms',
      headers: { cookie },
    });
    expect(allowedApi.statusCode).toBe(200);

    const allowedMedia = await app.inject({
      method: 'GET',
      url: '/media/dialogue:hsk3-mock:07',
      headers: { cookie },
    });
    expect(allowedMedia.statusCode).toBe(200);
    expect(allowedMedia.headers['content-type']).toContain('audio/mpeg');

    const tamperedCookie = `${cookie.slice(0, -1)}${cookie.endsWith('a') ? 'b' : 'a'}`;
    const rejectedTampered = await app.inject({
      method: 'GET',
      url: '/atoms',
      headers: { cookie: tamperedCookie },
    });
    expect(rejectedTampered.statusCode).toBe(401);

    // Advance past 30-day TTL: token expires.
    nowMs += 31 * 24 * 60 * 60 * 1000;
    const rejectedExpired = await app.inject({
      method: 'GET',
      url: '/atoms',
      headers: { cookie },
    });
    expect(rejectedExpired.statusCode).toBe(401);

    const logout = await app.inject({ method: 'POST', url: '/auth/logout' });
    expect(logout.statusCode).toBe(200);
    expect(String(logout.headers['set-cookie'])).toContain('Max-Age=0');

    await app.close();
  });

  it('rate limits repeated failed login attempts and recovers after the window', async () => {
    let nowMs = Date.UTC(2026, 5, 1, 12, 0, 0);
    const app = buildApp({
      db: testDb,
      userId: DEFAULT_USER_ID,
      authPassword: 'correct-horse-battery',
      now: () => new Date(nowMs),
    });

    for (let i = 0; i < 10; i += 1) {
      const attempt = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: { password: 'nope' },
      });
      expect(attempt.statusCode).toBe(401);
    }

    const lockedOut = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { password: 'correct-horse-battery' },
    });
    expect(lockedOut.statusCode).toBe(429);
    expect(lockedOut.json()).toEqual({ error: 'too_many_attempts' });

    nowMs += 15 * 60 * 1000 + 1;
    const recovered = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { password: 'correct-horse-battery' },
    });
    expect(recovered.statusCode).toBe(200);

    await app.close();
  });
});

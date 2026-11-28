import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { buildApp } from '../../api/src/app.js';
import { createPrismaClient } from '../../api/src/db.js';

export const browserUserId = 'browser-test-learner';
export const browserNow = new Date('2026-10-01T10:00:00Z');
export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

export function guardedTestUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url === process.env.DATABASE_URL || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must name a distinct _test database');
  }
  return url;
}

export async function startBrowserHarness(): Promise<{
  apiUrl: string; webUrl: string; audioDir: string; setNow(now: Date): void; close(): Promise<void>;
}> {
  const db = createPrismaClient(guardedTestUrl());
  const audioDir = await mkdtemp(join(tmpdir(), 'browser-audio-'));
  let clock = browserNow;
  const app = buildApp({ db, userId: browserUserId, now: () => clock, audioDir });
  let vite: Awaited<ReturnType<typeof createViteServer>> | undefined;
  let server: ReturnType<typeof createServer> | undefined;
  async function close(): Promise<void> {
    try {
      if (server?.listening) await new Promise<void>((done, reject) => { server!.close((error) => error ? reject(error) : done()); server!.closeAllConnections(); });
    } finally {
      try { await vite?.close(); } finally {
        try { await app.close(); } finally {
          await db.$disconnect();
          await rm(audioDir, { recursive: true, force: true });
        }
      }
    }
  }
  try {
    await db.$executeRawUnsafe('TRUNCATE TABLE "ReviewState", "Composition", "Atom", "User" RESTART IDENTITY CASCADE');
    await db.$executeRaw`UPDATE "ContentVersion" SET "activeGraphDigest" = NULL, "sourceHashes" = '{}'::jsonb, diagnostics = NULL, "updatedAt" = CURRENT_TIMESTAMP WHERE id = 1`;
    execFileSync('uv', ['run', '--python', '3.12', '--with', 'psycopg[binary]==3.2.10', 'python', '-m', 'seeder.test.export_browser_fixture', '--audio-dir', audioDir], { cwd: repoRoot, encoding: 'utf8' });
    await db.user.create({ data: { id: browserUserId } });
    const apiUrl = await app.listen({ host: '127.0.0.1', port: 0 });
    vite = await createViteServer({ root: resolve(repoRoot, 'apps/web'), appType: 'spa', server: { middlewareMode: true, hmr: false, proxy: {
      '/api': { target: apiUrl, rewrite: (path) => path.replace(/^\/api(?=\/|$)/, '') },
      '/media': { target: apiUrl },
    } } });
    server = createServer(vite.middlewares);
    await new Promise<void>((done, reject) => { server!.once('error', reject); server!.listen(0, '127.0.0.1', done); });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Missing disposable web address');
    return { apiUrl, webUrl: `http://127.0.0.1:${address.port}`, audioDir, setNow: (now) => { clock = now; }, close };
  } catch (error) { await close(); throw error; }
}

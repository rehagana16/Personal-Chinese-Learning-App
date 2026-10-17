import { spawn } from 'node:child_process';
import { lstat, mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audioHealthPageSchema, type AtomSummary } from '@app/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { inspectAudioPage } from '../src/content-health/audio-inspection.js';
import { testDb } from './db-helper.js';
import { encodeCursor } from '../src/pagination.js';

const dirs: string[] = [];
vi.mock('node:fs/promises', async (importOriginal) => {
  const original = await importOriginal<typeof import('node:fs/promises')>();
  return { ...original, lstat: vi.fn(original.lstat) };
});
vi.mock('node:child_process', async (importOriginal) => {
  const original = await importOriginal<typeof import('node:child_process')>();
  return { ...original, spawn: vi.fn(() => { throw new Error('decoder started'); }) };
});
const clock = new Date('2026-10-14T12:00:00.000Z');
const atom = (id: string): AtomSummary => ({
  id, kind: 'syllable', track: 'pinyin', form: id, label: id, meaning: null, pinyin: null,
});
const entry = (id: string, audioBasename: string | null) => ({ atom: atom(id), audioBasename });

async function audioDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'audio-health-'));
  dirs.push(dir);
  return dir;
}

beforeEach(async () => {
  const original = await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
  vi.mocked(lstat).mockImplementation(original.lstat);
  vi.mocked(spawn).mockClear();
});

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('audio health inspection', () => {
  it('deduplicates basenames and bounds concurrent readers', async () => {
    const dir = await audioDir();
    let active = 0;
    let maxActive = 0;
    const seen = new Map<string, number>();
    vi.mocked(lstat).mockImplementation(async (path) => {
      const name = String(path);
      seen.set(name, (seen.get(name) ?? 0) + 1);
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return { isFile: () => true, size: 64 } as Awaited<ReturnType<typeof lstat>>;
    });
    const page = Array.from({ length: 50 }, (_, index) => entry(`syllable:${index}`, `clip${index % 25}`));
    const pages = await Promise.all([inspectAudioPage(page, dir), inspectAudioPage(page, dir)]);
    expect(maxActive).toBeLessThanOrEqual(4);
    expect(maxActive).toBeGreaterThan(1);
    expect(pages[0]!.inspection).toEqual({ distinctFiles: 25, inspectedFiles: 25, unavailableFiles: 0 });
    expect(pages[0]!.items).toHaveLength(50);
    expect(pages[0]!.items.every((item) => item.status === 'present-unverified')).toBe(true);
    expect(seen.size).toBe(25);
    expect([...seen.values()]).toEqual(Array(25).fill(2));
    await expect(inspectAudioPage(Array.from({ length: 51 }, (_, index) =>
      entry(`syllable:extra${index}`, `extra${index}`)), dir)).rejects.toThrow(RangeError);
    expect(vi.mocked(spawn)).not.toHaveBeenCalled();
  });

  it('distinguishes absence from failed inspection and keeps host paths private', async () => {
    const dir = await audioDir();
    await writeFile(join(dir, 'small.mp3'), Buffer.alloc(63));
    await writeFile(join(dir, 'min.mp3'), Buffer.alloc(64));
    await writeFile(join(dir, 'max.mp3'), Buffer.alloc(262144));
    await writeFile(join(dir, 'large.mp3'), Buffer.alloc(262145));
    await mkdir(join(dir, 'folder.mp3'));
    const actual = (await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises')).lstat;
    vi.mocked(lstat).mockImplementation(async (path, options) => {
      if (String(path).endsWith('link.mp3')) {
        return { isFile: () => false, isSymbolicLink: () => true, size: 64 } as
          Awaited<ReturnType<typeof lstat>>;
      }
      if (String(path).endsWith('denied.mp3')) {
        throw Object.assign(new Error(`permission denied: ${dir}`), { code: 'EACCES' });
      }
      return actual(path, options);
    });
    const names = [null, '../escape', 'missing', 'small', 'min', 'max', 'large', 'folder', 'link', 'denied'];
    const page = await inspectAudioPage(names.map((name, index) => entry(`syllable:${index}`, name)), dir);
    expect(page.items.map((item) => item.status)).toEqual([
      'unmapped', 'unsafe-mapping', 'missing', 'invalid-file', 'present-unverified',
      'present-unverified', 'invalid-file', 'invalid-file', 'invalid-file', 'inspection-unavailable',
    ]);
    expect(page.inspection).toEqual({ distinctFiles: 8, inspectedFiles: 7, unavailableFiles: 1 });
    expect(JSON.stringify(page)).not.toContain(dir);
    expect(JSON.stringify(page)).not.toContain('permission denied');
    const unavailable = await inspectAudioPage([entry('syllable:x', 'min')]);
    expect(unavailable.items[0]?.status).toBe('inspection-unavailable');
    expect(unavailable.inspection).toEqual({ distinctFiles: 1, inspectedFiles: 0, unavailableFiles: 1 });
    expect(vi.mocked(spawn)).not.toHaveBeenCalled();
  });

  it('pages only required atoms and rejects wrong, malformed, and stale cursors', async () => {
    const dir = await audioDir();
    for (let index = 0; index < 51; index += 1) {
      const id = `syllable:${String(index).padStart(2, '0')}`;
      await testDb.atom.create({ data: { id, kind: 'syllable', track: 'pinyin',
        form: id, label: id, audioBasename: index === 0 ? 'known' : null } });
    }
    await testDb.atom.create({ data: { id: 'stroke:ignored', kind: 'stroke', track: 'hanzi',
      form: 'x', label: 'x' } });
    await writeFile(join(dir, 'known.mp3'), Buffer.alloc(64));
    const app = buildApp({ db: testDb, userId: 'audio-reader', now: () => clock, audioDir: dir });
    const firstResponse = await app.inject({ method: 'GET', url: '/content/health/audio' });
    expect(firstResponse.statusCode, firstResponse.body).toBe(200);
    const first = audioHealthPageSchema.parse(firstResponse.json());
    expect(first.observedAt).toBe(clock.toISOString());
    expect(first.items).toHaveLength(50);
    expect(first.items[0]).toMatchObject({ atom: { id: 'syllable:00' }, status: 'present-unverified' });
    expect(first.inspection).toEqual({ distinctFiles: 1, inspectedFiles: 1, unavailableFiles: 0 });
    expect(first.nextCursor).toBeTruthy();
    const second = audioHealthPageSchema.parse((await app.inject({ method: 'GET',
      url: `/content/health/audio?cursor=${first.nextCursor}` })).json());
    expect(second.items.map((item) => item.atom.id)).toEqual(['syllable:50']);
    expect(second.nextCursor).toBeNull();
    expect((await app.inject({ method: 'GET', url: '/content/health/audio?limit=51' })).statusCode).toBe(400);
    expect((await app.inject({ method: 'GET', url: '/content/health/audio?cursor=bad' })).statusCode).toBe(400);
    const wrongScope = encodeCursor(JSON.stringify(['health', 'audio']), null, ['syllable:49']);
    expect((await app.inject({ method: 'GET',
      url: `/content/health/audio?cursor=${wrongScope}` })).statusCode).toBe(400);
    await testDb.contentVersion.update({ where: { id: 1 }, data: { activeGraphDigest: 'new-digest' } });
    expect((await app.inject({ method: 'GET',
      url: `/content/health/audio?cursor=${first.nextCursor}` })).statusCode).toBe(409);
    expect(vi.mocked(spawn)).not.toHaveBeenCalled();
  });

  it('continues file paging after the anchor atom leaves the audio set', async () => {
    const dir = await audioDir();
    const ids = Array.from({ length: 51 }, (_, index) => `character:${String(index).padStart(2, '0')}`);
    for (const id of ids) {
      await testDb.atom.create({ data: { id, kind: 'character', track: 'hanzi',
        form: id, label: id, pinyin: 'a' } });
    }
    const app = buildApp({ db: testDb, userId: 'audio-reader', now: () => clock, audioDir: dir });
    const first = audioHealthPageSchema.parse((await app.inject({ method: 'GET',
      url: '/content/health/audio' })).json());
    expect(first.items).toHaveLength(50);
    await testDb.atom.update({ where: { id: first.items.at(-1)!.atom.id }, data: { pinyin: null } });
    const response = await app.inject({ method: 'GET',
      url: `/content/health/audio?cursor=${first.nextCursor}` });
    expect(response.statusCode, response.body).toBe(200);
    const second = audioHealthPageSchema.parse(response.json());
    expect(second.items.map((item) => item.atom.id)).toEqual([ids[50]]);
    expect(second.nextCursor).toBeNull();
  });
});

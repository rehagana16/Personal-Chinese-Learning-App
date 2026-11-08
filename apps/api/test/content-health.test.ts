import { Prisma } from '@prisma/client';
import { contentHealthSchema, type SeedDiagnostic } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadContentHealth, requiresAudio } from '../src/content-health/health-repo.js';
import type { Db } from '../src/db.js';
import { testDb } from './db-helper.js';

const clock = new Date('2026-10-14T12:00:00.000Z');
const app = () => buildApp({ db: testDb, userId: 'health-reader', now: () => clock });
const diagnosticId = (digit: string) => digit.repeat(64);

async function atom(id: string, kind: string, extra: Record<string, unknown> = {}) {
  await testDb.atom.create({ data: {
    id, kind, track: ['initial', 'final', 'tone', 'syllable'].includes(kind) ? 'pinyin' : 'hanzi',
    form: id, label: id, meaning: null, ...extra,
  } });
}

async function get(category = 'decompositions', cursor?: string, limit = 50) {
  const url = `/content/health?category=${category}&limit=${limit}`
    + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');
  const response = await app().inject({ method: 'GET', url });
  if (response.statusCode === 500) throw new Error(response.body);
  return response;
}

async function setSnapshot(records: SeedDiagnostic[], overrides: Record<string, unknown> = {}) {
  await testDb.contentVersion.update({ where: { id: 1 }, data: {
    activeGraphDigest: 'graph-one', sourceHashes: { b: 'two', a: 'one' },
    diagnostics: { schemaVersion: 1, digest: 'graph-one', sourceHashes: { a: 'one', b: 'two' },
      records, ...overrides } as Prisma.InputJsonValue,
  } });
}

describe('content health', () => {
  it('reports unknown provenance honestly and keeps static findings', async () => {
    await atom('character:a', 'character', { pinyin: 'a', mnemonic: 'note' });
    await testDb.contentVersion.update({ where: { id: 1 }, data: { activeGraphDigest: 'graph-one' } });
    const missing = contentHealthSchema.parse((await get()).json());
    expect(missing.diagnosticsCoverage).toBe('not-captured');
    expect(missing.counts.decompositions).toEqual({ issues: null, affectedAtoms: null });
    expect(missing.counts.audio.issues).toBe(1);
    expect(missing.counts.mnemonics.issues).toBe(1);
    await setSnapshot([], { schemaVersion: 2 });
    expect(contentHealthSchema.parse((await get()).json()).diagnosticsCoverage).toBe('unavailable');
    await setSnapshot([], { digest: 'wrong' });
    expect(contentHealthSchema.parse((await get()).json()).counts.decompositions.issues).toBeNull();
    await setSnapshot([], { sourceHashes: { a: 'changed', b: 'two' } });
    expect(contentHealthSchema.parse((await get()).json()).diagnosticsCoverage).toBe('unavailable');
    await setSnapshot([]);
    const captured = contentHealthSchema.parse((await get()).json());
    expect(captured.diagnosticsCoverage).toBe('captured');
    expect(captured.counts.decompositions).toEqual({ issues: 0, affectedAtoms: 0 });
    expect(captured.items).toEqual([]);
    expect(JSON.stringify(captured)).not.toMatch(/sourceHashes|schemaVersion|records|mnemonicReviewed/);
  });

  it('links every emitted role and counts distinct affected atoms', async () => {
    await atom('character:one', 'character');
    await atom('component:one', 'component');
    const records: SeedDiagnostic[] = [
      { id: diagnosticId('a'), code: 'ids-fallback', atomIds: ['character:one', 'component:one'],
        subject: 'one', message: 'IDS fallback' },
      { id: diagnosticId('b'), code: 'multiple-readings', atomIds: ['character:one'],
        subject: 'one', message: 'Reading selected' },
      { id: diagnosticId('c'), code: 'unsupported-pinyin', atomIds: [],
        subject: 'unemitted', message: 'Reading rejected' },
      { id: diagnosticId('d'), code: 'stroke-fallback', atomIds: ['component:one'],
        subject: 'one', message: 'Stroke fallback' },
      { id: diagnosticId('e'), code: 'unknown-stroke', atomIds: ['component:one'],
        subject: 'one', message: 'Unknown stroke' },
      { id: diagnosticId('f'), code: 'weak-gloss', atomIds: ['character:one'],
        subject: 'one', message: 'Weak gloss' },
      { id: diagnosticId('9'), code: 'stroke-name-mismatch', atomIds: ['component:one'],
        subject: 'one', message: 'Stroke name mismatch' },
    ];
    await setSnapshot(records);
    const page = contentHealthSchema.parse((await get()).json());
    expect(page.counts.decompositions).toEqual({ issues: 7, affectedAtoms: 2 });
    expect(page.items.map((item) => item.code).sort()).toEqual(records.map((item) => item.code).sort());
    expect(page.items.find((item) => item.code === 'ids-fallback')?.atoms.map((item) => item.id))
      .toEqual(['character:one', 'component:one']);
    expect(page.items.find((item) => item.code === 'unsupported-pinyin')?.atoms).toEqual([]);
    expect(page.items.map((item) => item.id).sort()).toEqual(records.map((item) => item.id).sort());
    await setSnapshot([{ ...records[0]!, atomIds: ['missing'] }]);
    expect(contentHealthSchema.parse((await get()).json()).diagnosticsCoverage).toBe('unavailable');
  });

  it('ignores blank mnemonics and foundational roots but flags singletons and missing audio', async () => {
    await atom('stroke:root', 'stroke', { mnemonic: '  ' });
    await atom('initial:root', 'initial', { audioBasename: 'valid' });
    await atom('final:root', 'final');
    await atom('tone:root', 'tone');
    await atom('component:alone', 'component', { mnemonic: 'review me' });
    await atom('character:unsafe', 'character', { pinyin: 'an' });
    const orphans = contentHealthSchema.parse((await get('orphans')).json());
    expect(orphans.items.map((item) => item.atoms[0]?.id)).toEqual(['character:unsafe', 'component:alone']);
    expect(orphans.items.every((item) => item.code === 'orphan-atom')).toBe(true);
    const mnemonics = contentHealthSchema.parse((await get('mnemonics')).json());
    expect(mnemonics.items.map((item) => item.atoms[0]?.id)).toEqual(['component:alone']);
    const audio = contentHealthSchema.parse((await get('audio')).json());
    expect(audio.items.map((item) => item.code).sort()).toEqual(['missing-audio-mapping', 'missing-audio-mapping', 'missing-audio-mapping']);
    expect(requiresAudio({ kind: 'character', pinyin: '  ' })).toBe(false);
    expect(requiresAudio({ kind: 'character', pinyin: 'an' })).toBe(true);
    expect(requiresAudio({ kind: 'component', pinyin: 'an' })).toBe(false);
  });

  it('labels unsafe mappings in a projected snapshot', async () => {
    // The database constraint prevents this value in normal fixtures; defend older/corrupt snapshots.
    const row = {
      id: 'character:unsafe', kind: 'character', track: 'hanzi', form: '安', label: '安',
      meaning: null, pinyin: 'an', mnemonic: null, mnemonicReviewed: false,
      audioBasename: '../bad',
    };
    const db = {
      $transaction: async (callback: (tx: unknown) => Promise<unknown>) => callback({
        atom: { findMany: async () => [row] },
        composition: { findMany: async () => [] },
        contentVersion: { findUnique: async () => null },
      }),
    } as unknown as Db;
    const page = await loadContentHealth(db, { category: 'audio', limit: 50 }, clock);
    expect(page.items[0]).toMatchObject({ code: 'unsafe-audio-mapping', atoms: [{ id: row.id }] });
    expect(page.counts.audio).toEqual({ issues: 1, affectedAtoms: 1 });
  });

  it('pages sixty issues stably, rejects invalid/stale cursors, and preserves state', async () => {
    for (let index = 0; index < 60; index += 1) {
      await atom(`component:${String(index).padStart(2, '0')}`, 'component', { mnemonic: 'needs review' });
    }
    await testDb.user.create({ data: { id: 'health-reader' } });
    await testDb.reviewState.create({ data: {
      userId: 'health-reader', atomId: 'component:00', skill: 'write',
      verifiedSuccesses: 2, intervalDays: 1,
    } });
    const before = {
      atoms: await testDb.atom.findMany(),
      users: await testDb.user.findMany(),
      reviews: await testDb.reviewState.findMany(),
      sessions: await testDb.session.findMany(),
      reps: await testDb.rep.findMany(),
    };
    const first = contentHealthSchema.parse((await get('mnemonics')).json());
    expect(first.items).toHaveLength(50);
    expect(first.counts.mnemonics).toEqual({ issues: 60, affectedAtoms: 60 });
    const second = contentHealthSchema.parse((await get('mnemonics', first.nextCursor!)).json());
    expect(second.items).toHaveLength(10);
    expect([...first.items, ...second.items].map((item) => item.atoms[0]?.id))
      .toEqual(Array.from({ length: 60 }, (_, index) => `component:${String(index).padStart(2, '0')}`));
    expect((await get('audio', first.nextCursor!)).statusCode).toBe(400);
    expect((await get('mnemonics', 'invalid')).statusCode).toBe(400);
    await testDb.contentVersion.update({ where: { id: 1 }, data: { activeGraphDigest: 'next' } });
    expect((await get('mnemonics', first.nextCursor!)).statusCode).toBe(409);
    expect({
      atoms: await testDb.atom.findMany(),
      users: await testDb.user.findMany(),
      reviews: await testDb.reviewState.findMany(),
      sessions: await testDb.session.findMany(),
      reps: await testDb.rep.findMany(),
    }).toEqual(before);
    expect((await app().inject({ method: 'GET', url: '/health' })).json()).toEqual({ status: 'ok' });
  });

  it('continues issue paging after the anchor issue resolves', async () => {
    const ids = Array.from({ length: 60 }, (_, index) => `component:${String(index).padStart(2, '0')}`);
    for (const id of ids) await atom(id, 'component', { mnemonic: 'needs review' });
    const first = contentHealthSchema.parse((await get('mnemonics')).json());
    expect(first.items).toHaveLength(50);
    await testDb.atom.update({ where: { id: first.items.at(-1)!.atoms[0]!.id },
      data: { mnemonicReviewed: true } });
    const response = await get('mnemonics', first.nextCursor!);
    expect(response.statusCode, response.body).toBe(200);
    const second = contentHealthSchema.parse(response.json());
    expect(second.items.map((item) => item.atoms[0]?.id)).toEqual(ids.slice(50));
    const firstIds = new Set(first.items.map((item) => item.id));
    expect(second.items.some((item) => firstIds.has(item.id))).toBe(false);
    expect(second.nextCursor).toBeNull();
  });

  it('rejects malformed, forged, and overlong cursors on both health routes as invalid', async () => {
    await atom('component:00', 'component', { mnemonic: 'needs review' });
    await testDb.contentVersion.update({ where: { id: 1 }, data: { activeGraphDigest: 'graph-one' } });
    const forge = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const envelope = (scope: unknown[], key: unknown[], extra: Record<string, unknown> = {}) =>
      forge({ version: 1, scope: JSON.stringify(scope), digest: 'graph-one', key, ...extra });
    const routes = [
      { url: (cursor: string) => `/content/health?category=mnemonics&cursor=${cursor}`, scope: ['health', 'mnemonics'] },
      { url: (cursor: string) => `/content/health/audio?cursor=${cursor}`, scope: ['audio-health'] },
    ];
    for (const route of routes) {
      const get = (cursor: string) => app().inject({ method: 'GET', url: route.url(cursor) });
      expect((await get(envelope(route.scope, ['component:00']))).statusCode).toBe(200);
      const malformed = [
        '!!!', 'bm90LWpzb24', forge([1]), forge(null),
        envelope(route.scope, ['a'], { version: 2 }),
        envelope(route.scope, ['a'], { extra: true }),
        `${envelope(route.scope, ['a'])}A`,
        envelope(route.scope, []), envelope(route.scope, [1]), envelope(route.scope, ['']),
        envelope(route.scope, ['a', 'b']),
        envelope(['health', 'other'], ['a']),
      ];
      for (const cursor of malformed) {
        const response = await get(cursor);
        expect([response.statusCode, response.json()], cursor).toEqual([400, { error: 'invalid_cursor' }]);
      }
      const response = await get('A'.repeat(1025));
      expect([response.statusCode, response.json()]).toEqual([400, { error: 'invalid_cursor' }]);
      const invalidLimit = await app().inject({ method: 'GET', url: `${route.url('A'.repeat(1025))}&limit=0` });
      expect([invalidLimit.statusCode, invalidLimit.json()]).toEqual([400, { error: 'invalid_query' }]);
    }
  });
});

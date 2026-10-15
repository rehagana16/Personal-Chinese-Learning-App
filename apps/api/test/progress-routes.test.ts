import { describe, expect, it } from 'vitest';
import { progressNeighborhoodSchema, progressPageSchema } from '@app/contracts';
import { buildApp } from '../src/app.js';
import { testDb } from './db-helper.js';

const owner = 'learner:progress';
const other = 'learner:other';
const clock = new Date('2026-10-14T12:00:00.000Z');

function app(userId = owner) {
  return buildApp({ db: testDb, userId, now: () => clock });
}

async function atom(id: string, kind = 'stroke') {
  await testDb.atom.create({ data: {
    id, kind, track: 'hanzi', form: id, label: id, meaning: 'sample',
    mnemonic: 'private mnemonic', strokePaths: ['M 0 0 L 1 1'],
    strokeMedians: [[[0, 0], [1, 1]]],
  } });
}

async function snapshot() {
  return {
    users: await testDb.user.findMany({ orderBy: { id: 'asc' } }),
    reviews: await testDb.reviewState.findMany({ orderBy: { id: 'asc' } }),
    sessions: await testDb.session.findMany({ orderBy: { id: 'asc' } }),
    reps: await testDb.rep.findMany({ orderBy: { id: 'asc' } }),
  };
}

describe('progress routes', () => {
  it('isolates owners and bounds light projections', async () => {
    await testDb.user.createMany({ data: [{ id: owner }, { id: other }] });
    await atom('root');
    for (let index = 0; index < 60; index += 1) await atom(`whole:${String(index).padStart(2, '0')}`, 'component');
    await testDb.composition.create({ data: {
      parentId: 'whole:00', childId: 'root', slotIndex: 0,
      layout: 'stroke-seq', requiredSkills: ['write'],
    } });
    await testDb.reviewState.create({ data: {
      userId: other, atomId: 'root', skill: 'write', verifiedSuccesses: 2, intervalDays: 1,
    } });
    await testDb.contentVersion.update({ where: { id: 1 }, data: { activeGraphDigest: 'digest-one' } });
    const before = await snapshot();

    const allIds: string[] = [];
    let cursor: string | null = null;
    do {
      const url: string = `/progress?state=all&limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
      const response = await app().inject({ method: 'GET', url });
      expect(response.statusCode).toBe(200);
      const page = progressPageSchema.parse(response.json());
      expect(page.items.length).toBeLessThanOrEqual(50);
      expect(page.counts.total).toBe(61);
      expect(page.filteredCounts.total).toBe(61);
      expect(page.counts.locked).toBe(1);
      expect(JSON.stringify(page)).not.toMatch(/strokePaths|mnemonic|history|strokeMedians/);
      allIds.push(...page.items.map((item) => item.atom.id));
      cursor = page.nextCursor;
    } while (cursor);
    expect(allIds).toHaveLength(61);
    expect(new Set(allIds).size).toBe(61);

    const focus = await app().inject({ method: 'GET', url: '/progress/whole%3A00' });
    expect(focus.statusCode).toBe(200);
    expect(progressNeighborhoodSchema.parse(focus.json()).focus.state).toBe('locked');
    expect(await snapshot()).toEqual(before);
  });

  it('pages every repeated high-degree occurrence', async () => {
    await testDb.user.create({ data: { id: owner } });
    await atom('root');
    for (let index = 0; index < 30; index += 1) {
      const parentId = `whole:${String(index).padStart(2, '0')}`;
      await atom(parentId, 'component');
      await testDb.composition.createMany({ data: [0, 1].map((slotIndex) => ({
        parentId, childId: 'root', slotIndex, layout: 'stroke-seq', requiredSkills: ['write'],
      })) });
    }
    const before = await snapshot();
    const keys: string[] = [];
    let buildsCursor: string | null = null;
    do {
      const url: string = `/progress/root?limit=24${buildsCursor ? `&buildsCursor=${encodeURIComponent(buildsCursor)}` : ''}`;
      const response = await app().inject({ method: 'GET', url });
      expect(response.statusCode).toBe(200);
      const neighborhood = progressNeighborhoodSchema.parse(response.json());
      expect(neighborhood.builds.total).toBe(60);
      expect(neighborhood.builds.items.length).toBeLessThanOrEqual(24);
      expect(neighborhood.nodes.length).toBeLessThanOrEqual(49);
      expect(JSON.stringify(neighborhood)).not.toMatch(/strokePaths|mnemonic|history|strokeMedians/);
      keys.push(...neighborhood.builds.items.map((edge) => `${edge.parentId}:${edge.slotIndex}:${edge.childId}`));
      buildsCursor = neighborhood.builds.nextCursor;
    } while (buildsCursor);
    expect(keys).toHaveLength(60);
    expect(new Set(keys).size).toBe(60);
    expect(keys[0]).toBe('whole:00:0:root');
    expect(keys.at(-1)).toBe('whole:29:1:root');
    expect(await snapshot()).toEqual(before);
  });

  it('rejects cursors from another focus or direction', async () => {
    await testDb.user.create({ data: { id: owner } });
    await atom('root');
    await atom('other');
    await atom('whole', 'component');
    await atom('whole-two', 'component');
    await testDb.composition.createMany({ data: [
      { parentId: 'whole', childId: 'root', slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['write'] },
      { parentId: 'whole', childId: 'other', slotIndex: 1, layout: 'stroke-seq', requiredSkills: ['write'] },
      { parentId: 'whole-two', childId: 'root', slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['write'] },
    ] });
    await testDb.contentVersion.update({ where: { id: 1 }, data: { activeGraphDigest: 'digest-one' } });
    const page = (await app().inject({ method: 'GET', url: '/progress?state=all&limit=1' })).json();
    const builds = (await app().inject({ method: 'GET', url: '/progress/root?limit=1' })).json();
    const parts = (await app().inject({ method: 'GET', url: '/progress/whole?limit=1' })).json();
    expect(page.nextCursor).toBeTruthy();
    expect(parts.parts.nextCursor).toBeTruthy();

    const filter = await app().inject({ method: 'GET', url: `/progress?state=locked&cursor=${encodeURIComponent(page.nextCursor)}` });
    expect(filter.statusCode).toBe(400);
    expect(filter.json()).toEqual({ error: 'invalid_cursor' });
    const focus = await app().inject({ method: 'GET', url: `/progress/other?buildsCursor=${encodeURIComponent(builds.builds.nextCursor)}` });
    expect(focus.statusCode).toBe(400);
    expect(focus.json()).toEqual({ error: 'invalid_cursor' });
    const direction = await app().inject({ method: 'GET', url: `/progress/whole?buildsCursor=${encodeURIComponent(parts.parts.nextCursor)}` });
    expect(direction.statusCode).toBe(400);
    expect(direction.json()).toEqual({ error: 'invalid_cursor' });
    await testDb.contentVersion.update({ where: { id: 1 }, data: { activeGraphDigest: 'digest-two' } });
    const stale = await app().inject({ method: 'GET', url: `/progress?state=all&cursor=${encodeURIComponent(page.nextCursor)}` });
    expect(stale.statusCode).toBe(409);
    expect(stale.json()).toEqual({ error: 'stale_cursor' });
    const missing = await app().inject({ method: 'GET', url: '/progress/not-found' });
    expect(missing.statusCode).toBe(404);
    expect(missing.json()).toEqual({ error: 'atom_not_found' });
    expect((await app().inject({ method: 'GET', url: '/progress?limit=51' })).statusCode).toBe(400);
    expect((await app().inject({ method: 'GET', url: '/progress/root?limit=25' })).statusCode).toBe(400);
  });
});

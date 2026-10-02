import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const app = (userId = DEFAULT_USER_ID) => buildApp({ db: testDb, userId });

describe('GET /study/next-unlocks', () => {
  it('ranks locked atoms by unmet pairs then ID, bounds results, and omits geometry', async () => {
    await loadFixture(testDb);
    await testDb.atom.createMany({ data: ['aa', 'ab', 'ac', 'ad'].map((suffix) => ({
      id: `component:${suffix}`, kind: 'component', track: 'hanzi', form: suffix, label: suffix,
    })) });
    await testDb.composition.createMany({ data: [
      ...['aa', 'ab', 'ac', 'ad'].map((suffix) => ({ parentId: `component:${suffix}`,
        childId: 'stroke:heng', slotIndex: 0, layout: 'stroke-seq', requiredSkills: ['write'] })),
      { parentId: 'component:ad', childId: 'stroke:shu', slotIndex: 1,
        layout: 'stroke-seq', requiredSkills: ['write', 'recognize'] },
    ] });
    const response = await app().inject({ method: 'GET', url: '/study/next-unlocks' });
    expect(response.statusCode).toBe(200);
    const summary = response.json();
    expect(summary.items.length).toBeLessThanOrEqual(3);
    expect(summary.items.map((item: { atom: { id: string } }) => item.atom.id))
      .toEqual(['component:aa', 'component:ab', 'component:ac']);
    expect(summary.items[0].unmet).toEqual([{ atom: expect.objectContaining({ id: 'stroke:heng' }),
      skills: ['write'] }]);
    expect(JSON.stringify(summary)).not.toContain('strokeMedians');
  });

  it('groups unmet skills by child and excludes mastered pairs and unlocked atoms', async () => {
    await loadFixture(testDb);
    await testDb.composition.deleteMany({ where: { parentId: { not: 'character:ming' } } });
    await testDb.composition.create({ data: { parentId: 'character:ming',
      childId: 'component:yue', slotIndex: 2, layout: 'left-right',
      requiredSkills: ['write'] } });
    await testDb.reviewState.create({ data: { userId: DEFAULT_USER_ID, atomId: 'component:ri',
      skill: 'recognize', verifiedSuccesses: 2, intervalDays: 1 } });
    const response = await app().inject({ method: 'GET', url: '/study/next-unlocks' });
    expect(response.statusCode).toBe(200);
    const ming = response.json().items.find((item: { atom: { id: string } }) =>
      item.atom.id === 'character:ming');
    expect(ming.unmet).toEqual([
      { atom: expect.objectContaining({ id: 'component:ri' }), skills: ['write'] },
      { atom: expect.objectContaining({ id: 'component:yue' }), skills: ['recognize', 'write'] },
    ]);
  });
});

describe('GET /atoms/:id detail additions', () => {
  it('sorts direct dependents and returns latest 20 answered reps owned by user', async () => {
    await loadFixture(testDb);
    await testDb.user.create({ data: { id: 'user:other' } });
    await testDb.atom.createMany({ data: ['a', 'z'].map((suffix) => ({
      id: `component:${suffix}`, kind: 'component', track: 'hanzi', form: suffix, label: suffix,
    })) });
    await testDb.composition.createMany({ data: ['z', 'a'].map((suffix) => ({
      parentId: `component:${suffix}`, childId: 'stroke:heng', slotIndex: 0,
      layout: 'stroke-seq', requiredSkills: ['write'],
    })) });
    await testDb.composition.create({ data: { parentId: 'component:a', childId: 'stroke:heng',
      slotIndex: 1, layout: 'stroke-seq', requiredSkills: ['recognize'] } });
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40 } });
    const foreign = await testDb.session.create({ data: { userId: 'user:other', goalReps: 40 } });
    const answeredAt = new Date('2026-10-01T12:00:00Z');
    const owned = await Promise.all(Array.from({ length: 22 }, (_, position) => testDb.rep.create({
      data: { sessionId: session.id, atomId: 'stroke:heng', position, skill: 'write',
        drill: 'write-strokes', status: 'answered', correct: true, rating: 'good',
        provenance: 'verified', answeredAt },
    })));
    await testDb.rep.create({ data: { sessionId: foreign.id, atomId: 'stroke:heng', position: 0,
      skill: 'write', drill: 'write-strokes', status: 'answered', correct: false,
      rating: 'again', provenance: 'verified', answeredAt: new Date('2026-10-02T12:00:00Z') } });
    await testDb.rep.create({ data: { sessionId: session.id, atomId: 'stroke:heng', position: 22,
      skill: 'write', drill: 'write-strokes', status: 'pending' } });

    const response = await app().inject({ method: 'GET', url: '/atoms/stroke:heng' });
    expect(response.statusCode).toBe(200);
    const detail = response.json();
    expect(detail.dependents.map((atom: { id: string }) => atom.id))
      .toEqual(['component:a', 'component:ri', 'component:z']);
    expect(detail.history).toHaveLength(20);
    const ownedRepIds = new Set(owned.map((rep) => rep.id));
    expect(detail.history.every((row: { repId: string }) => ownedRepIds.has(row.repId))).toBe(true);
    expect(detail.history.map((row: { repId: string }) => row.repId))
      .toEqual(owned.map((rep) => rep.id).sort().reverse().slice(0, 20));
    expect(detail.parts).toEqual([]);
    expect(detail.unlocked).toBe(true);
  });
});

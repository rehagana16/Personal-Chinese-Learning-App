import { describe, expect, it } from 'vitest';
import { loadFrontier } from '../src/graph/frontier-repo.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

async function master(atomId: string, skill: string) {
  await testDb.reviewState.create({
    data: {
      userId: DEFAULT_USER_ID,
      atomId,
      skill,
      verifiedSuccesses: 2,
      intervalDays: 3,
      dueAt: new Date(NOW.getTime() + 3 * 86_400_000),
    },
  });
}

describe('loadFrontier', () => {
  it('offers only root atoms on a fresh profile', async () => {
    await loadFixture(testDb);

    const ids = [...new Set((await loadFrontier(testDb, DEFAULT_USER_ID, NOW)).map((i) => i.atomId))];

    expect(ids.sort()).toEqual([
      'final:iang',
      'initial:x',
      'stroke:heng',
      'stroke:pie',
      'stroke:shu',
      'tone:2',
      'tone:3',
    ]);
  });

  it('never offers a locked atom', async () => {
    await loadFixture(testDb);

    const ids = (await loadFrontier(testDb, DEFAULT_USER_ID, NOW)).map((i) => i.atomId);

    expect(ids).not.toContain('character:ming');
    expect(ids).not.toContain('component:ri');
  });

  it('offers a component once its strokes are mastered at write', async () => {
    await loadFixture(testDb);
    await master('stroke:shu', 'write');
    await master('stroke:heng', 'write');

    const ids = (await loadFrontier(testDb, DEFAULT_USER_ID, NOW)).map((i) => i.atomId);

    expect(ids).toContain('component:ri');
  });

  it('does not re-offer a pair already being studied', async () => {
    await loadFixture(testDb);
    await master('stroke:heng', 'write');

    const heng = (await loadFrontier(testDb, DEFAULT_USER_ID, NOW)).filter(
      (item) => item.atomId === 'stroke:heng',
    );

    expect(heng.map((item) => item.skill)).not.toContain('write');
  });

  it('reports seeded rank and introducer', async () => {
    await loadFixture(testDb);
    await testDb.atom.update({ where: { id: 'stroke:pie' }, data: { rank: 7 } });
    await testDb.atom.update({ where: { id: 'initial:x' }, data: { introducedById: 'character:ming' } });
    const frontier = await loadFrontier(testDb, DEFAULT_USER_ID, NOW);
    expect(frontier.find((item) => item.atomId === 'stroke:pie')).toMatchObject({ rank: 7, introducedBy: null });
    expect(frontier.find((item) => item.atomId === 'initial:x')?.introducedBy).toBe('character:ming');
  });

  it('never offers an assemble drill for an atom with no parts', async () => {
    await loadFixture(testDb);

    const strokeSkills = (await loadFrontier(testDb, DEFAULT_USER_ID, NOW))
      .filter((item) => item.atomId === 'stroke:heng')
      .map((item) => item.skill);

    expect(strokeSkills).not.toContain('assemble');
  });

  it('keeps hanzi skills and offers pinyin only for hearing', async () => {
    await loadFixture(testDb);
    const frontier = await loadFrontier(testDb, DEFAULT_USER_ID, NOW);

    expect(frontier.filter((item) => item.atomId === 'stroke:heng').map((item) => item.skill).sort())
      .toEqual(['recognize', 'write']);
    expect(frontier.filter((item) => item.atomId === 'initial:x').map((item) => item.skill))
      .toEqual(['hear']);
    expect(frontier.some((item) => item.skill === 'say')).toBe(false);
  });
});

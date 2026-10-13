import { describe, expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { testDb } from './db-helper.js';

describe('loadFixture', () => {
  it('inserts the two-track fixture graph', async () => {
    await loadFixture(testDb);

    expect(await testDb.atom.count()).toBe(11);
    expect(await testDb.composition.count()).toBe(7);
  });

  it('is idempotent, so re-running the loader never duplicates atoms', async () => {
    await loadFixture(testDb);
    await loadFixture(testDb);

    expect(await testDb.atom.count()).toBe(11);
    expect(await testDb.composition.count()).toBe(7);
  });

  it('creates exactly one default user', async () => {
    await loadFixture(testDb);
    await loadFixture(testDb);

    expect(await testDb.user.count()).toBe(1);
  });

  it('leaves row contents intact on a re-run, not just row counts', async () => {
    await loadFixture(testDb);
    const snapshot = async () => ({
      atoms: await testDb.atom.findMany({ orderBy: { id: 'asc' } }),
      edges: await testDb.composition.findMany({ orderBy: { id: 'asc' } }),
      users: await testDb.user.findMany({ orderBy: { id: 'asc' } }),
    });
    const before = await snapshot();
    await loadFixture(testDb);
    expect(await snapshot()).toEqual(before);

    const component = await testDb.atom.findUnique({ where: { id: 'component:ri' } });
    expect(component).toMatchObject({
      form: '日', kind: 'component', track: 'hanzi',
      mnemonicReviewed: false,
      strokePaths: ['M 200 900 L 200 100', 'M 200 900 L 800 900 L 800 100', 'M 200 500 L 800 500', 'M 200 100 L 800 100'],
      strokeMedians: [[[200, 900], [200, 100]], [[200, 900], [800, 900], [800, 100]], [[200, 500], [800, 500]], [[200, 100], [800, 100]]],
      audioBasename: null,
    });

    const edge = await testDb.composition.findUnique({
      where: { parentId_slotIndex: { parentId: 'character:ming', slotIndex: 0 } },
    });
    expect(edge).toMatchObject({
      childId: 'component:ri',
      layout: 'left-right',
      requiredSkills: ['recognize', 'write'],
    });
  });
});

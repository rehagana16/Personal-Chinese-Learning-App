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
    await loadFixture(testDb);

    const component = await testDb.atom.findUnique({ where: { id: 'component:ri' } });
    expect(component).toMatchObject({
      form: '日', kind: 'component', track: 'hanzi',
      mnemonicReviewed: false,
      strokePaths: null,
      strokeMedians: null,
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

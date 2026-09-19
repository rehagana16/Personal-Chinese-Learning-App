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
});

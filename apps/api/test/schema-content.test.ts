import { describe, expect, it } from 'vitest';
import { testDb } from './db-helper.js';

describe('content metadata migration', () => {
  it('provides a lockable version row before the first content seed', async () => {
    const version = await testDb.contentVersion.findUnique({ where: { id: 1 } });

    expect(version).toMatchObject({ id: 1 });
    expect(version?.sourceHashes).not.toBeNull();
  });

  it('rejects a second content version row', async () => {
    await expect(testDb.contentVersion.create({
      data: { id: 2, sourceHashes: {} },
    })).rejects.toThrow();
  });
});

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

  it('can store a diagnostic snapshot for this fixture', async () => {
    await testDb.$executeRawUnsafe(
      'UPDATE "ContentVersion" SET diagnostics = $1::jsonb WHERE id = 1',
      JSON.stringify({ schemaVersion: 1, records: [{ id: 'fixture' }] }),
    );
    const rows = await testDb.$queryRawUnsafe<Array<{ diagnostics: unknown }>>(
      'SELECT diagnostics FROM "ContentVersion" WHERE id = 1',
    );
    expect(rows[0]?.diagnostics).toEqual({ schemaVersion: 1, records: [{ id: 'fixture' }] });
  });

  it('starts the next fixture without the prior diagnostic snapshot', async () => {
    const rows = await testDb.$queryRawUnsafe<Array<{ isNull: boolean }>>(
      'SELECT diagnostics IS NULL AS "isNull" FROM "ContentVersion" WHERE id = 1',
    );
    expect(rows[0]?.isNull).toBe(true);
  });
});

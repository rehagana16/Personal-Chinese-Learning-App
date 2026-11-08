import { describe, expect, it } from 'vitest';
import { atomSchema } from '@app/contracts';
import { publicAtomFields } from '../src/atom-row.js';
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

  it('stores teaching order without changing the published atom shape', async () => {
    await testDb.atom.create({ data: { id: 'character:one', kind: 'character', track: 'hanzi', form: '一', label: '一', rank: 3 } });
    await testDb.atom.create({ data: { id: 'syllable:yi1', kind: 'syllable', track: 'pinyin', form: 'yī', label: 'yī', rank: 4, introducedById: 'character:one' } });
    const row = await testDb.atom.findUniqueOrThrow({ where: { id: 'syllable:yi1' } });
    expect(row).toMatchObject({ rank: 4, introducedById: 'character:one' });
    const published = atomSchema.parse(publicAtomFields(row));
    expect(published).not.toHaveProperty('rank');
    expect(published).not.toHaveProperty('introducedById');
    await testDb.atom.delete({ where: { id: 'character:one' } });
    expect((await testDb.atom.findUniqueOrThrow({ where: { id: 'syllable:yi1' } })).introducedById).toBeNull();
    expect((await testDb.atom.create({ data: { id: 'stroke:x', kind: 'stroke', track: 'hanzi', form: 'x', label: 'x' } })).rank).toBe(0);
  });

  it('stores other readings without changing the published atom shape', async () => {
    const otherReadings = [{ pinyin: 'zhang3', form: 'zhǎng', meaning: 'chief' }];
    await testDb.atom.create({ data: { id: 'character:long', kind: 'character', track: 'hanzi', form: '长', label: '长', pinyin: 'chang2', otherReadings } });
    const row = await testDb.atom.findUniqueOrThrow({ where: { id: 'character:long' } });
    expect(row.otherReadings).toEqual(otherReadings);
    expect(atomSchema.parse(publicAtomFields(row))).not.toHaveProperty('otherReadings');
    expect((await testDb.atom.create({ data: { id: 'stroke:y', kind: 'stroke', track: 'hanzi', form: 'y', label: 'y' } })).otherReadings).toBeNull();
  });
});

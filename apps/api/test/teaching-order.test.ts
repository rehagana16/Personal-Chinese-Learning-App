import { describe, expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { startSession } from '../src/session/session-service.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-10-18T10:00:00.000Z');

describe('teaching order', () => {
  it('introduces new atoms by seeded rank, not by ID', async () => {
    await loadFixture(testDb);
    await testDb.atom.update({ where: { id: 'stroke:shu' }, data: { rank: 0 } });
    await testDb.atom.update({ where: { id: 'stroke:pie' }, data: { rank: 1 } });
    await testDb.atom.update({ where: { id: 'stroke:heng' }, data: { rank: 2 } });
    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const strokes = session.reps.filter((rep) => rep.atom.kind === 'stroke').map((rep) => rep.atom.id);
    expect([...new Set(strokes)]).toEqual(['stroke:shu', 'stroke:pie', 'stroke:heng']);
  });
});

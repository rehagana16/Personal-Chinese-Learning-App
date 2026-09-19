import { describe, expect, it } from 'vitest';
import { isUnlocked } from '@app/domain';
import { loadGraph, loadMasteryLookup } from '../src/graph/graph-repo.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

async function setMastery(
  atomId: string,
  skill: string,
  verifiedSuccesses: number,
  intervalDays: number,
) {
  await testDb.reviewState.create({
    data: { userId: DEFAULT_USER_ID, atomId, skill, verifiedSuccesses, intervalDays },
  });
}

describe('loadGraph', () => {
  it('rebuilds the composition edges out of the database', async () => {
    await loadFixture(testDb);
    const graph = await loadGraph(testDb);

    expect(graph.edgesByParent.get('character:ming')?.length).toBe(2);
    expect(graph.edgesByChild.get('stroke:heng')?.length).toBe(1);
  });
});

describe('loadMasteryLookup', () => {
  it('reports an atom above the bar as mastered', async () => {
    await loadFixture(testDb);
    await setMastery('stroke:shu', 'write', 3, 6);

    const isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isMastered('stroke:shu', 'write')).toBe(true);
  });

  it('reports an atom below the interval bar as not mastered', async () => {
    await loadFixture(testDb);
    await setMastery('stroke:shu', 'write', 5, 0.2);

    const isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isMastered('stroke:shu', 'write')).toBe(false);
  });

  it('reports an atom with no review row as not mastered', async () => {
    await loadFixture(testDb);

    const isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isMastered('stroke:shu', 'write')).toBe(false);
  });

  it('drives the unlock rule end to end against real rows', async () => {
    await loadFixture(testDb);
    await setMastery('stroke:shu', 'write', 2, 1);

    const graph = await loadGraph(testDb);
    let isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isUnlocked('component:ri', graph, isMastered)).toBe(false);

    await setMastery('stroke:heng', 'write', 2, 1);
    isMastered = await loadMasteryLookup(testDb, DEFAULT_USER_ID);
    expect(isUnlocked('component:ri', graph, isMastered)).toBe(true);
  });
});

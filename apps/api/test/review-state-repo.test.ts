import { describe, expect, it } from 'vitest';
import { applyRating, emptySchedulerState } from '@app/scheduler';
import {
  loadDueItems,
  loadSchedulerState,
  saveSchedulerState,
} from '../src/scheduler/review-state-repo.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

describe('loadSchedulerState', () => {
  it('returns a fresh state for an atom never studied', async () => {
    await loadFixture(testDb);

    const state = await loadSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', NOW);

    expect(state).toMatchObject({ reps: 0, intervalDays: 0, fsrsState: 0 });
    expect(state.dueAt).toEqual(NOW);
  });
});

describe('saveSchedulerState', () => {
  it('round-trips a scheduled card through Postgres', async () => {
    await loadFixture(testDb);
    const scheduled = applyRating(emptySchedulerState(NOW), 'good', NOW);

    await saveSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', scheduled, 1);
    const reloaded = await loadSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', NOW);

    expect(reloaded.reps).toBe(scheduled.reps);
    expect(reloaded.stability).toBeCloseTo(scheduled.stability, 6);
    expect(reloaded.difficulty).toBeCloseTo(scheduled.difficulty, 6);
    expect(reloaded.intervalDays).toBe(scheduled.intervalDays);
    expect(reloaded.fsrsState).toBe(scheduled.fsrsState);
    expect(reloaded.learningSteps).toBe(scheduled.learningSteps);
    expect(reloaded.dueAt.toISOString()).toBe(scheduled.dueAt.toISOString());
    expect(reloaded.lastReviewAt?.toISOString()).toBe(scheduled.lastReviewAt?.toISOString());
  });

  it('accumulates verified successes across saves', async () => {
    await loadFixture(testDb);
    const state = applyRating(emptySchedulerState(NOW), 'good', NOW);

    await saveSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', state, 1);
    await saveSchedulerState(testDb, DEFAULT_USER_ID, 'stroke:heng', 'write', state, 1);

    const row = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: 'stroke:heng', skill: 'write' },
    });
    expect(row.verifiedSuccesses).toBe(2);
  });

  it('does not count a self-reported success toward the mastery bar', async () => {
    await loadFixture(testDb);
    const state = applyRating(emptySchedulerState(NOW), 'good', NOW);

    await saveSchedulerState(testDb, DEFAULT_USER_ID, 'syllable:xiang3', 'say', state, 0);

    const row = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: 'syllable:xiang3', skill: 'say' },
    });
    expect(row.verifiedSuccesses).toBe(0);
    expect(row.reps).toBe(state.reps);
  });
});

describe('loadDueItems', () => {
  it('returns only schedulable items due at or before the cutoff', async () => {
    await loadFixture(testDb);

    await testDb.reviewState.createMany({
      data: [
        {
          userId: DEFAULT_USER_ID,
          atomId: 'stroke:heng',
          skill: 'write',
          dueAt: new Date(NOW.getTime() - 60_000),
        },
        {
          userId: DEFAULT_USER_ID,
          atomId: 'stroke:shu',
          skill: 'write',
          dueAt: new Date(NOW.getTime() + 60_000),
        },
        {
          userId: DEFAULT_USER_ID,
          atomId: 'initial:x',
          skill: 'hear',
          dueAt: new Date(NOW.getTime() - 60_000),
        },
        {
          userId: DEFAULT_USER_ID,
          atomId: 'syllable:xiang3',
          skill: 'say',
          dueAt: new Date(NOW.getTime() - 60_000),
        },
      ],
    });

    expect(await loadDueItems(testDb, DEFAULT_USER_ID, NOW)).toEqual([
      { atomId: 'stroke:heng', skill: 'write', dueAt: new Date(NOW.getTime() - 60_000) },
      { atomId: 'initial:x', skill: 'hear', dueAt: new Date(NOW.getTime() - 60_000) },
    ]);
  });

  it('ignores rows with no due date, which have never been scheduled', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'stroke:heng', skill: 'write' },
    });

    expect(await loadDueItems(testDb, DEFAULT_USER_ID, NOW)).toEqual([]);
  });
});

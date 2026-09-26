import { describe, expect, it } from 'vitest';
import { applyRating, emptySchedulerState } from '../src/index.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');
const LATER = new Date('2026-09-20T10:00:00.000Z');

describe('emptySchedulerState', () => {
  it('starts due immediately so a new atom is studiable at once', () => {
    const state = emptySchedulerState(NOW);

    expect(state.dueAt).toEqual(NOW);
    expect(state.reps).toBe(0);
    expect(state.intervalDays).toBe(0);
  });
});

describe('applyRating', () => {
  it('counts a rep and moves the due date forward on a good answer', () => {
    const after = applyRating(emptySchedulerState(NOW), 'good', NOW);

    expect(after.reps).toBe(1);
    expect(after.dueAt.getTime()).toBeGreaterThan(NOW.getTime());
    expect(after.lastReviewAt).toEqual(NOW);
  });

  it('gives a later due date for easy than for hard on the same card', () => {
    const base = applyRating(emptySchedulerState(NOW), 'good', NOW);

    const hard = applyRating(base, 'hard', LATER);
    const easy = applyRating(base, 'easy', LATER);

    expect(easy.dueAt.getTime()).toBeGreaterThan(hard.dueAt.getTime());
  });

  it('records a lapse when a reviewed card is failed', () => {
    let state = applyRating(emptySchedulerState(NOW), 'easy', NOW);
    state = applyRating(state, 'easy', LATER);
    const lapsesBefore = state.lapses;

    const failed = applyRating(state, 'again', new Date('2026-09-25T10:00:00.000Z'));

    expect(failed.lapses).toBe(lapsesBefore + 1);
  });

  it('eventually reaches an interval of at least a day, which the mastery bar requires', () => {
    let state = emptySchedulerState(NOW);
    let now = NOW;

    for (let i = 0; i < 4; i += 1) {
      state = applyRating(state, 'easy', now);
      now = new Date(state.dueAt.getTime());
    }

    expect(state.intervalDays).toBeGreaterThanOrEqual(1);
  });

  it('survives a round-trip through the persisted shape between reviews', () => {
    const first = applyRating(emptySchedulerState(NOW), 'good', NOW);
    const persisted = {
      ...first,
      dueAt: new Date(first.dueAt.toISOString()),
      lastReviewAt: first.lastReviewAt === null ? null : new Date(first.lastReviewAt.toISOString()),
    };

    const second = applyRating(persisted, 'good', new Date(persisted.dueAt.getTime()));

    expect(second.reps).toBe(2);
  });
});

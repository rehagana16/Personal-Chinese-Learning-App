import { describe, expect, it } from 'vitest';
import { createEmptyCard } from 'ts-fsrs';
import { cardToState, stateToCard } from '../src/index.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

describe('cardToState', () => {
  it('projects a fresh card onto the persisted shape', () => {
    const state = cardToState(createEmptyCard(NOW));

    expect(state).toMatchObject({
      stability: 0,
      difficulty: 0,
      intervalDays: 0,
      reps: 0,
      lapses: 0,
      fsrsState: 0,
      learningSteps: 0,
      lastReviewAt: null,
    });
    expect(state.dueAt).toEqual(NOW);
  });
});

describe('stateToCard', () => {
  it('round-trips without losing any field FSRS needs', () => {
    const original = createEmptyCard(NOW);
    const restored = stateToCard(cardToState(original));

    expect(restored.due).toEqual(original.due);
    expect(restored.stability).toBe(original.stability);
    expect(restored.difficulty).toBe(original.difficulty);
    expect(restored.scheduled_days).toBe(original.scheduled_days);
    expect(restored.learning_steps).toBe(original.learning_steps);
    expect(restored.reps).toBe(original.reps);
    expect(restored.lapses).toBe(original.lapses);
    expect(restored.state).toBe(original.state);
    expect(restored.last_review).toBeUndefined();
  });

  it('round-trips a reviewed card, preserving last_review', () => {
    const reviewed = {
      ...createEmptyCard(NOW),
      stability: 4.5,
      difficulty: 6.1,
      scheduled_days: 3,
      learning_steps: 2,
      reps: 5,
      lapses: 1,
      last_review: new Date('2026-09-16T10:00:00.000Z'),
    };

    const restored = stateToCard(cardToState(reviewed));

    expect(restored.stability).toBe(4.5);
    expect(restored.difficulty).toBe(6.1);
    expect(restored.scheduled_days).toBe(3);
    expect(restored.learning_steps).toBe(2);
    expect(restored.last_review).toEqual(new Date('2026-09-16T10:00:00.000Z'));
  });
});

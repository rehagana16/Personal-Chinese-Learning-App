import { Rating, createEmptyCard, fsrs, generatorParameters, type Grade } from 'ts-fsrs';
import type { Rating as DomainRating } from '@app/contracts';
import { cardToState, stateToCard, type SchedulerState } from './state.js';

/**
 * Fuzz is disabled so a given card and rating always produce the same due date.
 * Scheduling that varies run to run cannot be asserted in tests, and this app
 * has one user whose review load does not need spreading across days.
 */
const scheduler = fsrs(generatorParameters({ enable_fuzz: false }));

const GRADE_BY_NAME: Record<DomainRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

export function emptySchedulerState(now: Date): SchedulerState {
  return cardToState(createEmptyCard(now));
}

export function applyRating(
  state: SchedulerState,
  rating: DomainRating,
  now: Date,
): SchedulerState {
  const { card } = scheduler.next(stateToCard(state), now, GRADE_BY_NAME[rating]);
  return cardToState(card);
}

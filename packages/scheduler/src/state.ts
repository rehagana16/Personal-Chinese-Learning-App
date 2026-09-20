import { createEmptyCard, type Card, type State } from 'ts-fsrs';

/**
 * The persisted projection of an FSRS card. Every field FSRS needs to continue
 * scheduling must be here, or a reload would silently reset the card's history.
 * `intervalDays` mirrors the card's `scheduled_days`, and is the field the
 * mastery bar in @app/domain reads: a card still in sub-day learning steps has
 * an interval of 0 and therefore cannot count as mastered.
 */
export interface SchedulerState {
  stability: number;
  difficulty: number;
  intervalDays: number;
  dueAt: Date;
  reps: number;
  lapses: number;
  fsrsState: number;
  learningSteps: number;
  lastReviewAt: Date | null;
}

export function cardToState(card: Card): SchedulerState {
  return {
    stability: card.stability,
    difficulty: card.difficulty,
    intervalDays: card.scheduled_days,
    dueAt: card.due,
    reps: card.reps,
    lapses: card.lapses,
    fsrsState: card.state,
    learningSteps: card.learning_steps,
    lastReviewAt: card.last_review ?? null,
  };
}

export function stateToCard(state: SchedulerState): Card {
  const base = createEmptyCard(state.dueAt);

  return {
    ...base,
    due: state.dueAt,
    stability: state.stability,
    difficulty: state.difficulty,
    scheduled_days: state.intervalDays,
    learning_steps: state.learningSteps,
    reps: state.reps,
    lapses: state.lapses,
    state: state.fsrsState as State,
    ...(state.lastReviewAt === null ? {} : { last_review: state.lastReviewAt }),
  };
}

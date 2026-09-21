import type { AtomKind, Skill, Track } from '@app/contracts';

export const DEFAULT_NEW_BUDGET = 8;
export const DEFAULT_DAILY_GOAL = 40;
export const DEFAULT_OVERDUE_CAP = 60;
export const BACKLOG_THRESHOLD = 60;

/** Skills this plan can grade honestly. Hearing and speaking need seeded audio. */
export const SCHEDULABLE_SKILLS: readonly Skill[] = ['recognize', 'write', 'assemble'];

/**
 * An unchecked frontier is how spaced-repetition apps die: new material keeps
 * arriving while the review debt grows, every session becomes failure, and the
 * learner stops. Once the backlog reaches the threshold, no new atoms are
 * introduced until it clears. This is a rule, not a setting.
 */
export function newAtomBudget(overdueCount: number): number {
  return overdueCount >= BACKLOG_THRESHOLD ? 0 : DEFAULT_NEW_BUDGET;
}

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

export interface DueItem {
  atomId: string;
  skill: Skill;
  dueAt: Date;
}

export interface FrontierItem {
  atomId: string;
  skill: Skill;
  depth: number;
  track: Track;
  kind: AtomKind;
}

export interface QueueInput {
  now: Date;
  due: readonly DueItem[];
  frontier: readonly FrontierItem[];
  newBudget: number;
  overdueCap: number;
}

export interface QueueItem {
  atomId: string;
  skill: Skill;
  isNew: boolean;
}

function schedulable(skill: Skill): boolean {
  return SCHEDULABLE_SKILLS.includes(skill);
}

export function buildQueue(input: QueueInput): QueueItem[] {
  const overdue = input.due
    .filter((item) => schedulable(item.skill) && item.dueAt.getTime() <= input.now.getTime())
    .slice()
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime() || a.atomId.localeCompare(b.atomId))
    .slice(0, input.overdueCap)
    .map((item) => ({ atomId: item.atomId, skill: item.skill, isNew: false }));

  const fresh = input.frontier
    .filter((item) => schedulable(item.skill))
    .slice()
    .sort((a, b) => a.depth - b.depth || a.atomId.localeCompare(b.atomId))
    .slice(0, Math.max(0, input.newBudget))
    .map((item) => ({ atomId: item.atomId, skill: item.skill, isNew: true }));

  return [...overdue, ...fresh];
}

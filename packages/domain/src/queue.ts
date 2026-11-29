import type { AtomKind, Skill, Track } from '@app/contracts';

export const DEFAULT_NEW_BUDGET = 8;
export const DEFAULT_DAILY_GOAL = 40;
export const DEFAULT_OVERDUE_CAP = 60;
export const BACKLOG_THRESHOLD = 60;

/** Skills the server can grade honestly. Audio eligibility is checked by the API. */
export const SCHEDULABLE_SKILLS: readonly Skill[] = ['recognize', 'write', 'assemble', 'hear'];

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
  rank: number;
  /** The character that introduces this sound; the pair waits until that character has started. */
  introducedBy: string | null;
  track: Track;
  kind: AtomKind;
}

export interface QueueInput {
  now: Date;
  due: readonly DueItem[];
  frontier: readonly FrontierItem[];
  newBudget: number;
  overdueCap: number;
  introduced?: ReadonlySet<string>;
}

export interface QueueItem {
  atomId: string;
  skill: Skill;
  isNew: boolean;
}

export function skillsForAtom(track: Track, kind: AtomKind, hasParts: boolean): readonly Skill[] {
  if (kind === 'course-objective') return [];
  if (track === 'pinyin') return ['hear'];
  return hasParts ? ['recognize', 'write', 'assemble'] : ['recognize', 'write'];
}

function schedulable(skill: Skill): boolean {
  return SCHEDULABLE_SKILLS.includes(skill);
}

/**
 * New pairs in seeded teaching order. A sound waits until the character that
 * introduces it has any review state, so characters come before their sounds.
 */
export function orderNewItems<T extends FrontierItem>(items: readonly T[], introduced: ReadonlySet<string>): T[] {
  return items
    .filter((item) => item.introducedBy === null || introduced.has(item.introducedBy))
    .slice()
    .sort((a, b) => a.rank - b.rank || a.atomId.localeCompare(b.atomId));
}

export function buildQueue(input: QueueInput): QueueItem[] {
  const overdue = input.due
    .filter((item) => schedulable(item.skill) && item.dueAt.getTime() <= input.now.getTime())
    .slice()
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime() || a.atomId.localeCompare(b.atomId))
    .slice(0, input.overdueCap)
    .map((item) => ({ atomId: item.atomId, skill: item.skill, isNew: false }));

  const fresh = orderNewItems(input.frontier.filter((item) => schedulable(item.skill)), input.introduced ?? new Set())
    .slice(0, Math.max(0, input.newBudget))
    .map((item) => ({ atomId: item.atomId, skill: item.skill, isNew: true }));

  return [...overdue, ...fresh];
}

export interface InterleaveItem {
  id: string;
  group: string;
}

/**
 * Chooses the largest remaining group that differs from the prior item when
 * possible. First appearance breaks ties and each bucket keeps its input order,
 * so the result is deterministic and avoids avoidable adjacent repeats.
 */
export function interleave<T extends InterleaveItem>(items: readonly T[]): T[] {
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const bucket = buckets.get(item.group) ?? [];
    bucket.push(item);
    buckets.set(item.group, bucket);
  }

  const offsets = new Map<string, number>();
  const out: T[] = [];
  let previousGroup: string | undefined;

  while (out.length < items.length) {
    let selectedGroup: string | undefined;
    let selectedRemaining = -1;

    for (const [group, bucket] of buckets) {
      const remaining = bucket.length - (offsets.get(group) ?? 0);
      if (group === previousGroup || remaining <= 0 || remaining <= selectedRemaining) continue;

      selectedGroup = group;
      selectedRemaining = remaining;
    }

    if (selectedGroup === undefined) {
      for (const [group, bucket] of buckets) {
        const remaining = bucket.length - (offsets.get(group) ?? 0);
        if (remaining > 0 && remaining > selectedRemaining) {
          selectedGroup = group;
          selectedRemaining = remaining;
        }
      }
    }

    if (selectedGroup === undefined || selectedRemaining <= 0) break;

    const offset = offsets.get(selectedGroup) ?? 0;
    const next = buckets.get(selectedGroup)?.[offset];
    if (next === undefined) break;

    out.push(next);
    offsets.set(selectedGroup, offset + 1);
    previousGroup = selectedGroup;
  }

  return out;
}

/** The interleaving group for a queue item: track first, then atom kind. */
export function groupOf(track: Track, kind: AtomKind): string {
  return `${track}:${kind}`;
}

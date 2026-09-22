import { skillSchema, type Skill } from '@app/contracts';
import { SCHEDULABLE_SKILLS, type DueItem } from '@app/domain';
import { emptySchedulerState, type SchedulerState } from '@app/scheduler';
import type { Tx } from '../db.js';

export async function loadSchedulerState(
  db: Tx,
  userId: string,
  atomId: string,
  skill: Skill,
  now: Date,
): Promise<SchedulerState> {
  const row = await db.reviewState.findUnique({
    where: { userId_atomId_skill: { userId, atomId, skill } },
  });

  if (row === null || row.dueAt === null) return emptySchedulerState(now);

  return {
    stability: row.stability,
    difficulty: row.difficulty,
    intervalDays: row.intervalDays,
    dueAt: row.dueAt,
    reps: row.reps,
    lapses: row.lapses,
    fsrsState: row.fsrsState,
    learningSteps: row.learningSteps,
    lastReviewAt: row.lastReviewAt,
  };
}

/**
 * `verifiedSuccessDelta` is 1 only for a correct rep the server could verify.
 * Speech reps pass 0, which is what stops tone-deaf ASR from unlocking atoms.
 */
export async function saveSchedulerState(
  db: Tx,
  userId: string,
  atomId: string,
  skill: Skill,
  state: SchedulerState,
  verifiedSuccessDelta: number,
): Promise<void> {
  const scalars = {
    stability: state.stability,
    difficulty: state.difficulty,
    intervalDays: state.intervalDays,
    dueAt: state.dueAt,
    reps: state.reps,
    lapses: state.lapses,
    fsrsState: state.fsrsState,
    learningSteps: state.learningSteps,
    lastReviewAt: state.lastReviewAt,
  };

  await db.reviewState.upsert({
    where: { userId_atomId_skill: { userId, atomId, skill } },
    create: { userId, atomId, skill, ...scalars, verifiedSuccesses: verifiedSuccessDelta },
    update: { ...scalars, verifiedSuccesses: { increment: verifiedSuccessDelta } },
  });
}

export async function loadDueItems(db: Tx, userId: string, now: Date): Promise<DueItem[]> {
  const rows = await db.reviewState.findMany({
    where: {
      userId,
      skill: { in: [...SCHEDULABLE_SKILLS] },
      dueAt: { not: null, lte: now },
    },
    select: { atomId: true, skill: true, dueAt: true },
    orderBy: { dueAt: 'asc' },
  });

  return rows.flatMap((row) =>
    row.dueAt === null
      ? []
      : [{ atomId: row.atomId, skill: skillSchema.parse(row.skill), dueAt: row.dueAt }],
  );
}

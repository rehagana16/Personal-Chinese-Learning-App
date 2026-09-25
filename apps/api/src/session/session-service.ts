import type { Prisma } from '@prisma/client';
import {
  atomKindSchema,
  atomSchema,
  drillSchema,
  skillSchema,
  trackSchema,
  type SessionView,
} from '@app/contracts';
import {
  DEFAULT_DAILY_GOAL,
  DEFAULT_OVERDUE_CAP,
  buildQueue,
  drillFor,
  groupOf,
  interleave,
  isUnlocked,
} from '@app/domain';
import type { Db, Tx } from '../db.js';
import { loadFrontier } from '../graph/frontier-repo.js';
import { loadGraph, loadMasteryLookup } from '../graph/graph-repo.js';
import { loadDueItems } from '../scheduler/review-state-repo.js';
import { remainingDailyBudget } from '../stats/stats-service.js';
import { buildPrompt } from './prompt-builder.js';

const SESSION_INCLUDE = {
  reps: {
    where: { status: 'pending' },
    orderBy: { position: 'asc' },
    include: { atom: true },
  },
} as const;

/** Call inside a transaction before reading or changing a user's session state. */
export async function lockUserForSession(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
}

export async function currentSession(db: Tx, userId: string): Promise<SessionView | null> {
  const row = await db.session.findFirst({
    where: { userId, completedAt: null },
    orderBy: { startedAt: 'desc' },
    include: SESSION_INCLUDE,
  });

  return row === null ? null : toView(db, userId, row);
}

export async function startSession(db: Db, userId: string, now: Date): Promise<SessionView> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const existing = await currentSession(tx, userId);
    if (existing !== null) return existing;

    const [due, frontier, atoms, graph, isMastered] = await Promise.all([
      loadDueItems(tx, userId, now),
      loadFrontier(tx, userId, now),
      tx.atom.findMany({ orderBy: { id: 'asc' } }),
      loadGraph(tx),
      loadMasteryLookup(tx, userId),
    ]);
    const atomById = new Map(atoms.map((atom) => [atom.id, atom]));
    const unlockedIds = new Set(
      atoms.filter((atom) => isUnlocked(atom.id, graph, isMastered)).map((atom) => atom.id),
    );
    const canPrompt = (atomId: string, skill: string): boolean => {
      const atom = atomById.get(atomId);
      if (atom === undefined || !unlockedIds.has(atomId)) return false;
      const drill = drillFor(atomKindSchema.parse(atom.kind), skillSchema.parse(skill));
      return drill !== 'assemble' || (graph.edgesByParent.get(atomId) ?? []).every(
        (edge) => unlockedIds.has(edge.childId),
      );
    };
    const eligibleDue = due.filter((item) => canPrompt(item.atomId, item.skill));
    const eligibleFrontier = frontier.filter((item) => canPrompt(item.atomId, item.skill));

    const selected = buildQueue({
      now,
      due: eligibleDue,
      frontier: eligibleFrontier,
      newBudget: await remainingDailyBudget(tx, userId, now, eligibleDue.length),
      overdueCap: DEFAULT_OVERDUE_CAP,
    });
    const ordered = interleave(selected.map((item, index) => {
      const atom = atomById.get(item.atomId);
      if (atom === undefined) throw new Error(`queued atom ${item.atomId} is missing from the database`);
      return {
        id: `${item.atomId}:${item.skill}:${index}`,
        group: groupOf(trackSchema.parse(atom.track), atomKindSchema.parse(atom.kind)),
        item,
      };
    })).map((entry) => entry.item);

    const created = await tx.session.create({
      data: {
        userId,
        goalReps: DEFAULT_DAILY_GOAL,
        startedAt: now,
        reps: {
          create: ordered.map((item, position) => {
            const atom = atomById.get(item.atomId);
            if (atom === undefined) throw new Error(`queued atom ${item.atomId} is missing from the database`);
            return {
              position,
              atomId: item.atomId,
              skill: item.skill,
              drill: drillFor(atomKindSchema.parse(atom.kind), item.skill),
              isNew: item.isNew,
            };
          }),
        },
      },
      include: SESSION_INCLUDE,
    });

    return toView(tx, userId, created);
  }, { maxWait: 15_000, timeout: 15_000 });
}

export async function completeSession(
  db: Db,
  userId: string,
  sessionId: string,
  now: Date,
): Promise<void> {
  await db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const updated = await tx.session.updateMany({
      where: { id: sessionId, userId, completedAt: null },
      data: { completedAt: now },
    });
    if (updated.count > 0) return;

    const owned = await tx.session.findFirst({
      where: { id: sessionId, userId },
      select: { completedAt: true },
    });
    if (owned !== null && owned.completedAt !== null) return;
    throw new Error('session not found');
  }, { maxWait: 15_000, timeout: 15_000 });
}

interface SessionRow {
  id: string;
  goalReps: number;
  completedAt: Date | null;
  reps: {
    id: string;
    position: number;
    skill: string;
    drill: string;
    isNew: boolean;
    atom: unknown;
  }[];
}

async function toView(db: Tx, userId: string, row: SessionRow): Promise<SessionView> {
  const [graph, isMastered, atoms] = await Promise.all([
    loadGraph(db),
    loadMasteryLookup(db, userId),
    db.atom.findMany({ orderBy: { id: 'asc' } }),
  ]);
  const pool = atoms
    .filter((atom) => isUnlocked(atom.id, graph, isMastered))
    .map((atom) => atomSchema.parse(atom));
  const eligibleIds = new Set(pool.map((atom) => atom.id));

  return {
    id: row.id,
    goalReps: row.goalReps,
    completedAt: row.completedAt === null ? null : row.completedAt.toISOString(),
    reps: row.reps.flatMap((rep) => {
      const atom = atomSchema.parse(rep.atom);
      const drill = drillSchema.parse(rep.drill);
      if (!eligibleIds.has(atom.id)) return [];
      if (drill === 'assemble' && !(graph.edgesByParent.get(atom.id) ?? []).every(
        (edge) => eligibleIds.has(edge.childId),
      )) return [];

      const prompt = buildPrompt(drill, atom, pool, graph);
      return [{
        id: rep.id,
        position: rep.position,
        atom,
        skill: skillSchema.parse(rep.skill),
        drill,
        isNew: rep.isNew,
        choices: prompt.choices,
        slots: prompt.slots,
        candidates: prompt.candidates,
      }];
    }),
  };
}

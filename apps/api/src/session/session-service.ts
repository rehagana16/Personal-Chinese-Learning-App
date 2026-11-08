import type { Prisma } from '@prisma/client';
import {
  atomKindSchema,
  atomSchema,
  drillSchema,
  skillSchema,
  trackSchema,
  strokeContextSchema,
  guidedPhaseSchema,
  type SessionView,
  type SessionCapabilities,
} from '@app/contracts';
import {
  DEFAULT_DAILY_GOAL,
  DEFAULT_OVERDUE_CAP,
  buildQueue,
  drillFor,
  groupOf,
  interleave,
  isUnlocked,
  orderNewItems,
  type DueItem,
  type FrontierItem,
} from '@app/domain';
import type { Db, Tx } from '../db.js';
import { loadFrontier } from '../graph/frontier-repo.js';
import { loadGraph, loadMasteryLookup } from '../graph/graph-repo.js';
import { promptEligibility } from '../graph/prompt-eligibility.js';
import { hasUsableAudio } from '../media/routes.js';
import { loadDueItems } from '../scheduler/review-state-repo.js';
import { offeredNewPairsToday, remainingDailyBudget } from '../stats/stats-service.js';
import { resolveWritingPrompt } from './writing-reference-repo.js';
import { buildPrompt } from './prompt-builder.js';
import { publicAtomFields } from '../atom-row.js';
import { findStrokeContext } from './stroke-context.js';

const SESSION_INCLUDE = {
  reps: {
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

export async function currentSession(
  db: Db, userId: string, audioDir?: string,
): Promise<SessionView | null> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    return currentSessionLocked(tx, userId, audioDir);
  }, { maxWait: 15_000, timeout: 15_000 });
}

async function currentSessionLocked(
  db: Tx, userId: string, audioDir?: string,
): Promise<SessionView | null> {
  const row = await db.session.findFirst({
    where: { userId, completedAt: null },
    orderBy: { startedAt: 'desc' },
    include: SESSION_INCLUDE,
  });

  if (row !== null) {
    await db.rep.updateMany({
      where: { sessionId: row.id, status: 'pending', skill: 'write', drill: { not: 'write-strokes' } },
      data: { drill: 'write-strokes' },
    });
    for (const rep of row.reps) {
      if (rep.status === 'pending' && rep.skill === 'write') rep.drill = 'write-strokes';
    }
    const skippedIds = (await Promise.all(row.reps.map(async (rep) =>
      rep.status === 'pending' && rep.skill === 'hear' && !await hasUsableAudio(rep.atom.audioBasename, audioDir)
        ? rep.id
        : null,
    ))).filter((id): id is string => id !== null);
    if (skippedIds.length > 0) {
      await db.rep.updateMany({
        where: { id: { in: skippedIds }, status: 'pending' },
        data: { status: 'skipped' },
      });
      for (const rep of row.reps) if (skippedIds.includes(rep.id)) rep.status = 'skipped';
    }
  }

  return row === null ? null : toView(db, userId, row, audioDir);
}

export async function startSession(
  db: Db, userId: string, now: Date, audioDir?: string,
  capabilities: SessionCapabilities = { writing: true, guided: false },
): Promise<SessionView> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const existing = await currentSessionLocked(tx, userId, audioDir);
    if (existing !== null) return existing;

    const [due, frontier, atoms, graph, isMastered, introducedRows] = await Promise.all([
      loadDueItems(tx, userId, now),
      loadFrontier(tx, userId, now),
      tx.atom.findMany({ orderBy: { id: 'asc' } }),
      loadGraph(tx),
      loadMasteryLookup(tx, userId),
      tx.reviewState.findMany({ where: { userId }, select: { atomId: true }, distinct: ['atomId'] }),
    ]);
    const introduced = new Set(introducedRows.map((row) => row.atomId));
    const atomById = new Map(atoms.map((atom) => [atom.id, atom]));
    const canPromptWithoutAudio = promptEligibility(atoms, graph, isMastered);
    async function playableInOrder<T extends { atomId: string; skill: string }>(
      candidates: readonly T[], limit: number,
    ): Promise<T[]> {
      const playable: T[] = [];
      for (const item of candidates) {
        if (playable.length >= limit) break;
        if (item.skill !== 'hear'
          || await hasUsableAudio(atomById.get(item.atomId)?.audioBasename ?? null, audioDir)) {
          playable.push(item);
        }
      }
      return playable;
    }
    const eligibleDue = await playableInOrder<DueItem>(due
      .filter((item) => (capabilities.writing || item.skill !== 'write')
        && canPromptWithoutAudio(item.atomId, item.skill))
      .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime()
        || a.atomId.localeCompare(b.atomId)), DEFAULT_OVERDUE_CAP);
    const offeredPairs = await offeredNewPairsToday(tx, userId, now);
    const newBudget = await remainingDailyBudget(tx, userId, now, eligibleDue.length);
    const eligibleFrontier = await playableInOrder<FrontierItem>(orderNewItems(frontier
      .filter((item) => (capabilities.writing || item.skill !== 'write')
        && canPromptWithoutAudio(item.atomId, item.skill)
        && !offeredPairs.has(`${item.atomId}\u0000${item.skill}`)), introduced), newBudget);

    const selected = buildQueue({
      now,
      due: eligibleDue,
      frontier: eligibleFrontier,
      newBudget,
      overdueCap: DEFAULT_OVERDUE_CAP,
      introduced,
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
        guided: capabilities.guided ?? false,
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
              guidedPhase: item.isNew && capabilities.guided ? 'learn' : 'quiz',
            };
          }),
        },
      },
      include: SESSION_INCLUDE,
    });

    return toView(tx, userId, created, audioDir);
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

export async function advanceGuidedPhase(
  db: Db, userId: string, sessionId: string, repId: string,
  expected: 'learn' | 'example' | 'practice',
): Promise<'example' | 'practice' | 'quiz'> {
  const next = { learn: 'example', example: 'practice', practice: 'quiz' } as const;
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const rep = await tx.rep.findFirst({
      where: { id: repId, sessionId, session: { userId } },
      include: { session: { select: { completedAt: true } } },
    });
    if (!rep) throw new Error('rep not found');
    if (rep.session.completedAt !== null) throw new Error('session completed');
    if (rep.status !== 'pending') throw new Error('rep already answered');
    if (rep.guidedPhase === next[expected]) return next[expected];
    if (rep.guidedPhase !== expected) throw new Error('guided phase changed');
    await tx.rep.update({ where: { id: rep.id }, data: { guidedPhase: next[expected] } });
    return next[expected];
  }, { maxWait: 15_000, timeout: 15_000 });
}

export async function loadGuidedSummary(db: Db, userId: string, sessionId: string) {
  const session = await db.session.findFirst({
    where: { id: sessionId, userId, guided: true, completedAt: { not: null } },
    include: { reps: { orderBy: { position: 'asc' }, include: { atom: true } } },
  });
  if (!session) return null;
  const introduced = new Map<string, { id: string; form: string; label: string; meaning: string | null }>();
  const latest = new Map<string, { id: string; form: string; label: string; meaning: string | null; skill: ReturnType<typeof skillSchema.parse>; correct: boolean }>();
  for (const rep of session.reps) {
    const item = { id: rep.atom.id, form: rep.atom.form, label: rep.atom.label, meaning: rep.atom.meaning };
    if (rep.isNew && rep.guidedPhase !== 'learn') introduced.set(rep.atomId, item);
    if (rep.status === 'answered' && rep.correct !== null) {
      latest.set(`${rep.atomId}\u0000${rep.skill}`, { ...item, skill: skillSchema.parse(rep.skill), correct: rep.correct });
    }
  }
  return {
    introduced: [...introduced.values()],
    practiceAgain: [...latest.values()].filter((item) => !item.correct).map(({ correct: _correct, ...item }) => item),
  };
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
    guidedPhase: string;
    status: string;
    atom: unknown;
  }[];
}

async function toView(
  db: Tx, userId: string, row: SessionRow, audioDir?: string,
): Promise<SessionView> {
  const [graph, isMastered, atoms] = await Promise.all([
    loadGraph(db),
    loadMasteryLookup(db, userId),
    db.atom.findMany({ orderBy: { id: 'asc' } }),
  ]);
  const pool = atoms
    .filter((atom) => isUnlocked(atom.id, graph, isMastered))
    .map((atom) => atomSchema.parse(publicAtomFields(atom)));
  const eligibleIds = new Set(pool.map((atom) => atom.id));

  const pending = row.reps.filter(rep => rep.status === 'pending');
  const reps = await Promise.all(pending.map(async (rep) => {
    const atom = atomSchema.parse(publicAtomFields(rep.atom));
    const drill = drillSchema.parse(rep.drill);
    if (!eligibleIds.has(atom.id)) return null;
    if (drill === 'assemble' && !(graph.edgesByParent.get(atom.id) ?? []).every(
      (edge) => eligibleIds.has(edge.childId),
    )) return null;

    const prompt = buildPrompt(drill, atom, pool, graph);
    const audioUrl = await hasUsableAudio(atom.audioBasename, audioDir)
      ? `/media/${encodeURIComponent(atom.id)}` : null;
    return {
      id: rep.id,
      position: rep.position,
      atom,
      audioUrl,
      writing: rep.skill === 'write' || (atom.kind === 'stroke' && rep.skill === 'recognize')
        ? await resolveWritingPrompt(db, atom) : null,
      skill: skillSchema.parse(rep.skill),
      drill,
      isNew: rep.isNew,
      guidedPhase: guidedPhaseSchema.parse(rep.guidedPhase),
      strokeContext: atom.kind === 'stroke' && rep.isNew
        ? strokeContextSchema.nullable().parse(findStrokeContext(atom.id, atoms, graph))
        : null,
      exampleParts: rep.guidedPhase !== 'quiz' && drill === 'assemble'
        ? (graph.edgesByParent.get(atom.id) ?? []).slice().sort((a, b) => a.slotIndex - b.slotIndex)
          .map((edge) => {
            const child = atoms.find((item) => item.id === edge.childId);
            if (!child) throw new Error(`Missing example child ${edge.childId}`);
            return { id: child.id, kind: atomKindSchema.parse(child.kind), form: child.form, label: child.label, meaning: child.meaning, pinyin: child.pinyin };
          })
        : [],
      choices: prompt.choices,
      slots: prompt.slots,
      candidates: prompt.candidates,
    };
  }));

  return {
    id: row.id,
    goalReps: row.goalReps,
    counts: {
      total: row.reps.length,
      answered: row.reps.filter(rep => rep.status === 'answered').length,
      skipped: row.reps.filter(rep => rep.status === 'skipped').length,
      pending: pending.length,
      unavailable: reps.filter(rep => rep === null).length,
    },
    completedAt: row.completedAt === null ? null : row.completedAt.toISOString(),
    reps: reps.filter((rep): rep is NonNullable<typeof rep> => rep !== null),
  };
}

import type { Stats } from '@app/contracts';
import {
  DEFAULT_DAILY_GOAL,
  newAtomBudget,
} from '@app/domain';
import type { Tx } from '../db.js';
import { loadGraph, loadMasteryLookup } from '../graph/graph-repo.js';
import { promptEligibility } from '../graph/prompt-eligibility.js';
import { canOfferLessonReview, lessonPairKey, loadLessonReviewTemplates } from '../lesson/review-eligibility.js';
import { hasUsableAudio } from '../media/routes.js';
import { loadDueItems } from '../scheduler/review-state-repo.js';

/**
 * The study day is defined in APP_TIMEZONE, defaulting to UTC. Answered reps
 * store this key so streak queries never re-derive time zones at read time.
 */
export function dayKeyFor(
  instant: Date,
  timeZone = process.env.APP_TIMEZONE ?? 'UTC',
): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value;

  return `${part('year')}-${part('month')}-${part('day')}`;
}

function previousDayKey(dayKey: string): string {
  const [year, month, day] = dayKey.split('-').map(Number);
  const asUtc = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1);
  return new Date(asUtc - 86_400_000).toISOString().slice(0, 10);
}

/**
 * Returns the conservative number of new (atom, skill) pairs still available
 * today. An offer consumes budget even when its session is closed or its rep
 * remains unanswered, so abandoning sessions cannot reset the daily limit.
 */
export async function remainingDailyBudget(
  db: Tx,
  userId: string,
  now: Date,
  overdueCount: number,
): Promise<number> {
  const usedPairs = await offeredNewPairsToday(db, userId, now);
  return Math.max(0, newAtomBudget(overdueCount) - usedPairs.size);
}

export async function offeredNewPairsToday(
  db: Tx,
  userId: string,
  now: Date,
): Promise<Set<string>> {
  const today = dayKeyFor(now);
  const offered = await db.rep.findMany({
    where: { isNew: true, session: { userId, lessonId: null } },
    select: {
      atomId: true,
      skill: true,
      session: { select: { startedAt: true } },
    },
  });
  return new Set(
    offered
      .filter((rep) => dayKeyFor(rep.session.startedAt) === today)
      .map((rep) => `${rep.atomId}\u0000${rep.skill}`),
  );
}

export async function loadStats(db: Tx, userId: string, now: Date, audioDir?: string): Promise<Stats> {
  const today = dayKeyFor(now);
  const [grouped, due, atoms, graph, isMastered, latestSession, lessonReviews] = await Promise.all([
    db.rep.groupBy({
      by: ['dayKey'],
      where: { status: 'answered', session: { userId }, dayKey: { not: null } },
      _count: { _all: true },
    }),
    loadDueItems(db, userId, now),
    db.atom.findMany({ select: { id: true, kind: true, track: true, pinyin: true, audioBasename: true } }),
    loadGraph(db),
    loadMasteryLookup(db, userId),
    db.session.findFirst({ where: { userId }, orderBy: { startedAt: 'desc' } }),
    loadLessonReviewTemplates(db, userId),
  ]);
  const canPromptWithoutAudio = promptEligibility(atoms, graph, isMastered);
  const atomById = new Map(atoms.map((atom) => [atom.id, atom]));
  const hearingCandidateIds = new Set(due
    .filter((item) => item.skill === 'hear' && canPromptWithoutAudio(item.atomId, item.skill))
    .map((item) => item.atomId));
  const audioAtomIds = new Set((await Promise.all([...hearingCandidateIds].map(async (atomId) =>
    await hasUsableAudio(atomById.get(atomId)?.audioBasename ?? null, audioDir) ? atomId : null,
  ))).filter((id): id is string => id !== null));
  const canPrompt = promptEligibility(atoms, graph, isMastered, audioAtomIds);
  const offers = await Promise.all(due.map((item) => {
    const template = lessonReviews.get(lessonPairKey(item.atomId, item.skill));
    return template ? canOfferLessonReview(db, template, audioDir) : canPrompt(item.atomId, item.skill);
  }));
  const overdueCount = offers.filter(Boolean).length;

  const goalReps = latestSession?.goalReps ?? DEFAULT_DAILY_GOAL;
  const countByDay = new Map(
    grouped.flatMap((row) =>
      row.dayKey === null ? [] : [[row.dayKey, row._count._all] as const],
    ),
  );
  const repsToday = countByDay.get(today) ?? 0;
  const goalMet = repsToday >= goalReps;

  let streakDays = 0;
  let cursor = goalMet ? today : previousDayKey(today);
  while ((countByDay.get(cursor) ?? 0) >= goalReps) {
    streakDays += 1;
    cursor = previousDayKey(cursor);
  }

  return {
    dayKey: today,
    repsToday,
    goalReps,
    goalMet,
    streakDays,
    overdueCount,
    newBudget: await remainingDailyBudget(db, userId, now, overdueCount),
  };
}

import { atomSchema, drillSchema, skillSchema, type Answer, type Atom, type Drill, type Skill, type RepResult, type SubmitRep } from '@app/contracts';
import {
  computeNewlyUnlocked,
  deriveRating,
  gradeAnswer,
  isUnlocked,
  type ExpectedAnswer,
  type Graph,
} from '@app/domain';
import { applyRating } from '@app/scheduler';
import type { Db, Tx } from '../db.js';
import { loadGraph, loadMasteryLookup } from '../graph/graph-repo.js';
import { hasUsableAudio } from '../media/routes.js';
import { loadSchedulerState, saveSchedulerState } from '../scheduler/review-state-repo.js';
import { dayKeyFor } from '../stats/stats-service.js';
import { resolveWritingPrompt } from './writing-reference-repo.js';
import { lockUserForSession } from './session-service.js';
import { publicAtomFields } from '../atom-row.js';

async function expectedAnswer(tx: Tx, atom: Atom, skill: Skill, drill: Drill, graph: Graph): Promise<ExpectedAnswer> {
  return {
    drill,
    strokeMedians: skill === 'write' ? (await resolveWritingPrompt(tx, atom))?.medians : undefined,
    atomId: atom.id, form: atom.form,
    answerText: skill === 'hear' && atom.kind === 'syllable' ? atom.pinyin ?? undefined : undefined,
    slots: (graph.edgesByParent.get(atom.id) ?? []).map((edge) => ({ slotIndex: edge.slotIndex, atomId: edge.childId })),
  };
}

export async function previewGuidedPractice(
  db: Db, userId: string, sessionId: string, repId: string, answer: Answer,
  audioDir?: string,
): Promise<{ correct: boolean; expected: string }> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const rep = await tx.rep.findFirst({ where: { id: repId, sessionId, session: { userId } }, include: { atom: true, session: true } });
    if (!rep) throw new Error('rep not found');
    if (rep.session.completedAt !== null) throw new Error('session completed');
    if (rep.status !== 'pending' || rep.guidedPhase !== 'practice') throw new Error('guided phase changed');
    const atom = atomSchema.parse(publicAtomFields(rep.atom));
    const skill = skillSchema.parse(rep.skill);
    const drill = drillSchema.parse(rep.drill);
    if (skill === 'hear' && !await hasUsableAudio(atom.audioBasename, audioDir)) throw new Error('rep audio unavailable');
    const graph = await loadGraph(tx);
    const mastered = await loadMasteryLookup(tx, userId);
    if (!isUnlocked(atom.id, graph, mastered) || (drill === 'assemble' &&
      (graph.edgesByParent.get(atom.id) ?? []).some((edge) => !isUnlocked(edge.childId, graph, mastered)))) throw new Error('rep target is locked');
    const outcome = gradeAnswer(await expectedAnswer(tx, atom, skill, drill, graph), answer);
    return { correct: outcome.correct, expected: outcome.expected };
  }, { maxWait: 15_000, timeout: 15_000 });
}

/** Grade, schedule, and recompute unlocks as one serialized user transaction. */
export async function submitRep(
  db: Db,
  userId: string,
  sessionId: string,
  repId: string,
  submission: SubmitRep,
  now: Date,
  audioDir?: string,
): Promise<RepResult> {
  const result = await db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const rep = await tx.rep.findFirst({
      where: { id: repId, sessionId, session: { userId } },
      include: { atom: true, session: { select: { completedAt: true, guided: true } } },
    });

    if (rep === null) throw new Error('rep not found');
    if (rep.session.completedAt !== null) throw new Error('session completed');
    if (rep.status !== 'pending') throw new Error('rep already answered');
    if (rep.guidedPhase !== 'quiz') throw new Error('guided practice incomplete');

    if (rep.skill === 'write' && rep.drill !== 'write-strokes') {
      await tx.rep.update({ where: { id: rep.id }, data: { drill: 'write-strokes' } });
      rep.drill = 'write-strokes';
    }
    const atom = atomSchema.parse(publicAtomFields(rep.atom));
    const skill = skillSchema.parse(rep.skill);
    const drill = drillSchema.parse(rep.drill);
    if (skill === 'hear' && (
      !await hasUsableAudio(atom.audioBasename, audioDir)
      || (atom.kind === 'syllable' && atom.pinyin === null)
    )) {
      await tx.rep.update({ where: { id: repId }, data: { status: 'skipped' } });
      return null;
    }
    const graph = await loadGraph(tx);
    const masteryBefore = await loadMasteryLookup(tx, userId);
    const wasUnlocked = (atomId: string) => isUnlocked(atomId, graph, masteryBefore);

    // A persisted queue does not authorize a target whose prerequisites changed.
    if (!wasUnlocked(atom.id) || (drill === 'assemble' &&
      (graph.edgesByParent.get(atom.id) ?? []).some((edge) => !wasUnlocked(edge.childId)))) {
      throw new Error('rep target is locked');
    }

    const outcome = gradeAnswer(await expectedAnswer(tx, atom, skill, drill, graph), submission.answer);
    const rating = deriveRating(outcome.correct, submission.effort);
    // A guided retry follows feedback that revealed the answer, so it is practice:
    // the original miss already rated the pair, and the retry must not add mastery evidence.
    if (rep.retryOfId === null) {
      const state = await loadSchedulerState(tx, userId, atom.id, skill, now);
      const verifiedDelta = outcome.correct && outcome.provenance === 'verified' ? 1 : 0;
      await saveSchedulerState(
        tx, userId, atom.id, skill, applyRating(state, rating, now), verifiedDelta,
      );
    }
    await tx.rep.update({
      where: { id: repId },
      data: {
        status: 'answered',
        correct: outcome.correct,
        rating,
        provenance: outcome.provenance,
        answeredAt: now,
        dayKey: dayKeyFor(now),
      },
    });

    if (!outcome.correct && rep.session.guided && rep.retryOfId === null) {
      const last = await tx.rep.aggregate({ where: { sessionId }, _max: { position: true } });
      await tx.rep.create({ data: {
        sessionId, position: (last._max.position ?? -1) + 1,
        atomId: rep.atomId, skill: rep.skill, drill: rep.drill,
        isNew: false, guidedPhase: 'quiz', retryOfId: rep.id,
      } });
    }

    const masteryAfter = await loadMasteryLookup(tx, userId);
    const unlockedIds = computeNewlyUnlocked(atom.id, graph, masteryAfter, wasUnlocked);
    const unlockedRows = unlockedIds.length === 0
      ? []
      : await tx.atom.findMany({ where: { id: { in: unlockedIds } }, orderBy: { id: 'asc' } });

    return {
      correct: outcome.correct,
      rating,
      provenance: outcome.provenance,
      expected: outcome.expected,
      newlyUnlocked: unlockedRows.map((row) => atomSchema.parse(publicAtomFields(row))),
    };
  }, { maxWait: 15_000, timeout: 15_000 });
  if (result === null) throw new Error('rep audio unavailable');
  return result;
}

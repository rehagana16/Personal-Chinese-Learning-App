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
import { ActiveSessionError, LessonError } from '../lesson/errors.js';
import { getLessonDefinition, getLessonQuestion } from '../lesson/catalog.js';
import { lessonPairKey, loadLessonReviewTemplates } from '../lesson/review-eligibility.js';
import { gradeLessonQuestion } from '../lesson/question-view.js';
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
    if (rep.session.lessonId) throw new ActiveSessionError(sessionId, 'lesson');
    if (rep.session.completedAt !== null) throw new Error('session completed');
    if (rep.status !== 'pending' || rep.guidedPhase !== 'practice') throw new Error('guided phase changed');
    if (answer.kind === 'writing-self-check') throw new LessonError(400, 'invalid_answer');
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
  validLessonSubmission = true,
): Promise<RepResult> {
  const result = await db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const rep = await tx.rep.findFirst({
      where: { id: repId, sessionId, session: { userId } },
      include: { atom: true, session: true },
    });

    if (rep === null) throw new Error('rep not found');
    if (rep.session.completedAt !== null) throw new Error('session completed');
    if (rep.status !== 'pending') throw new Error('rep already answered');
    if (rep.guidedPhase !== 'quiz') throw new Error('guided practice incomplete');
    const question = rep.lessonQuestionId ? getLessonQuestion(rep.lessonQuestionId) : undefined;
    if (rep.lessonQuestionId && (!question || question.targetAtomId !== rep.atomId || question.skill !== rep.skill)) {
      throw new LessonError(409, 'lesson_content_unavailable');
    }
    if (question && !validLessonSubmission) throw new LessonError(400, 'invalid_answer');
    if (submission.answer.kind === 'writing-self-check' && (!rep.session.lessonId || question?.skill !== 'write')) {
      throw new LessonError(400, 'invalid_answer');
    }
    if (rep.session.lessonId) {
      const lesson = rep.session.lessonVersion && getLessonDefinition(rep.session.lessonId, rep.session.lessonVersion);
      const phase = rep.session.lessonPhase;
      const round = rep.session.lessonRound;
      const allowed = lesson && (phase === 'quiz' ? lesson.quiz
        : phase === 'correction-quiz' ? lesson.corrections.map((item) => item.question) : []);
      if (!question || !allowed || !allowed.includes(question) || rep.lessonRound !== round) {
        throw new LessonError(409, 'lesson_step_changed');
      }
      const current = await tx.rep.findFirst({
        where: { sessionId, lessonRound: round, status: 'pending' }, orderBy: { position: 'asc' }, select: { id: true },
      });
      if (current?.id !== rep.id) throw new LessonError(409, 'lesson_question_changed');
    } else if (question) {
      const templates = await loadLessonReviewTemplates(tx, userId);
      if (templates.get(lessonPairKey(rep.atomId, rep.skill))?.id !== question.id) {
        throw new LessonError(409, 'lesson_review_unavailable');
      }
    }

    if (rep.skill === 'write' && rep.drill !== 'write-strokes') {
      await tx.rep.update({ where: { id: rep.id }, data: { drill: 'write-strokes' } });
      rep.drill = 'write-strokes';
    }
    const atom = atomSchema.parse(publicAtomFields(rep.atom));
    const skill = skillSchema.parse(rep.skill);
    const drill = drillSchema.parse(rep.drill);
    if (!question && skill === 'hear' && (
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
    if (!question && (!wasUnlocked(atom.id) || (drill === 'assemble' &&
      (graph.edgesByParent.get(atom.id) ?? []).some((edge) => !wasUnlocked(edge.childId))))) {
      throw new Error('rep target is locked');
    }

    const outcome = question
      ? await gradeLessonQuestion(tx, question, submission.answer, audioDir)
      : gradeAnswer(await expectedAnswer(tx, atom, skill, drill, graph), submission.answer);
    const rating = deriveRating(outcome.correct, submission.effort);
    // A guided retry follows feedback that revealed the answer, so it is practice:
    // the original miss already rated the pair, and the retry must not add mastery evidence.
    // Corrective teaching exposed the answer, so the next attempt resolves lesson
    // progress without adding another spaced-review rating or mastery success.
    if (rep.retryOfId === null && rep.session.lessonPhase !== 'correction-quiz') {
      const state = await loadSchedulerState(tx, userId, atom.id, skill, now);
      // The quiz can ask the same pair twice, and a later subchapter can use
      // that pair again. Keep those answers without rating them as spaced reviews.
      const lessonPracticeIntervalElapsed = state.lastReviewAt === null
        || now.getTime() - state.lastReviewAt.getTime() >= 86_400_000;
      if (!rep.session.lessonId || lessonPracticeIntervalElapsed) {
        const verifiedDelta = outcome.correct && outcome.provenance === 'verified' ? 1 : 0;
        await saveSchedulerState(
          tx, userId, atom.id, skill, applyRating(state, rating, now), verifiedDelta,
        );
      }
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

    if (!outcome.correct && !rep.session.lessonId && rep.session.guided && rep.retryOfId === null) {
      const last = await tx.rep.aggregate({ where: { sessionId }, _max: { position: true } });
      await tx.rep.create({ data: {
        sessionId, position: (last._max.position ?? -1) + 1,
        atomId: rep.atomId, skill: rep.skill, drill: rep.drill,
        isNew: false, guidedPhase: 'quiz', retryOfId: rep.id,
        ...(question ? { lessonQuestionId: question.id, lessonRound: (rep.lessonRound ?? 0) + 1,
          lessonChoiceOrder: rep.lessonChoiceOrder } : {}),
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

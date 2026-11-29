import type { Prisma, Session } from '@prisma/client';
import {
  lessonPhaseSchema, lessonSessionViewSchema, type LessonAdvanceInput, type LessonCatalogView,
  type LessonPracticeInput, type LessonSessionView, type SessionCapabilities,
} from '@app/contracts';
import { DEFAULT_DAILY_GOAL, nextLessonPhase, unresolvedLessonObjectives } from '@app/domain';
import type { Db, Tx } from '../db.js';
import { lockUserForSession } from '../session/session-service.js';
import { ActiveSessionError, LessonError } from './errors.js';
import { courseLessons, courseReviewAtoms, getLessonDefinition, getLessonQuestion } from './catalog.js';
import { pilotChapter, pilotNumbers, type LessonDefinition, type LessonLearningStep, type LessonQuestionDefinition } from './pilot.js';
import {
  gradeLessonQuestion, lessonAudioUrl, lessonDrill, lessonQuestionView, lessonWriting,
  questionAvailability, shuffledLessonChoices,
} from './question-view.js';

const include = { reps: { orderBy: { position: 'asc' } } } satisfies Prisma.SessionInclude;
type LessonRow = Prisma.SessionGetPayload<{ include: typeof include }>;
const transactionOptions = { maxWait: 15_000, timeout: 15_000 };

function definition(row: Session): LessonDefinition {
  const lesson = row.lessonId && row.lessonVersion && getLessonDefinition(row.lessonId, row.lessonVersion);
  if (!lesson) throw new LessonError(409, 'lesson_content_unavailable');
  return lesson;
}

async function ownedLesson(db: Tx, userId: string, sessionId: string) {
  const row = await db.session.findFirst({ where: { id: sessionId, userId, lessonId: { not: null } }, include });
  if (!row) throw new LessonError(404, 'lesson_session_not_found');
  return row;
}

function unresolved(row: LessonRow, lesson: LessonDefinition) {
  return unresolvedLessonObjectives(lesson.quiz, row.reps.flatMap((rep) => {
    if (!rep.lessonQuestionId || rep.lessonRound === null || rep.status !== 'answered' || rep.correct === null) return [];
    const question = getLessonQuestion(rep.lessonQuestionId);
    if (!question) throw new LessonError(409, 'lesson_content_unavailable');
    return [{ questionId: question.id, objectiveId: question.objectiveId, round: rep.lessonRound, correct: rep.correct }];
  }));
}

function teachingSteps(row: LessonRow, lesson: LessonDefinition, missed: readonly string[]): readonly LessonLearningStep[] {
  if (row.lessonPhase === 'learn') return lesson.learningSteps;
  if (row.lessonPhase !== 'correction-learn') return [];
  // Qualify IDs so an old teaching request cannot advance a later correction round.
  return lesson.corrections.filter(({ question }) => missed.includes(question.objectiveId))
    .flatMap(({ steps }) => steps.map((step) => ({ ...step, id: row.lessonRound + '/' + step.id })));
}

async function toView(db: Tx, row: LessonRow, audioDir?: string): Promise<LessonSessionView> {
  const lesson = definition(row);
  const phase = lessonPhaseSchema.parse(row.lessonPhase);
  const missed = unresolved(row, lesson);
  const steps = teachingSteps(row, lesson, missed);
  const step = steps[row.lessonStep];
  const reps = row.reps.filter((rep) => rep.lessonRound === row.lessonRound);
  const current = phase === 'quiz' || phase === 'correction-quiz' ? reps.find((rep) => rep.status === 'pending') : undefined;
  const question = current?.lessonQuestionId ? getLessonQuestion(current.lessonQuestionId) : undefined;
  if (current && !question) throw new LessonError(409, 'lesson_content_unavailable');

  const questionView = current && question
    ? await lessonQuestionView(db, question, current.id, current.lessonChoiceOrder, audioDir)
    : null;
  const practice = step?.practice
    ? await lessonQuestionView(db, step.practice, null, step.practice.choiceIds, audioDir, step.demonstrate !== undefined)
    : null;
  const demonstration = step?.demonstrate
    ? (practice?.writing ?? await lessonWriting(db, pilotNumbers[step.demonstrate - 1]!.characterId))
    : null;
  const references = await Promise.all((step?.references ?? []).map(async (number) => {
    const word = pilotNumbers[number - 1]!;
    return {
      label: word.name, quantity: number, character: step?.showCharacters ? word.glyph : null,
      pinyin: word.pinyin, audioUrl: await lessonAudioUrl(db, word.audioId, audioDir),
    };
  }));
  const lines = step?.lines && await Promise.all(step.lines.map(async ({ audioId, ...line }) => ({
    ...line, audioUrl: await lessonAudioUrl(db, audioId, audioDir),
  })));
  const taught = step && !step.vocabulary && (phase === 'learn' ? steps.slice(0, row.lessonStep) : lesson.learningSteps)
    .flatMap((item) => item.vocabulary ?? []);
  const words = step?.vocabulary ?? (taught || []);
  const vocabulary = words.length ? await Promise.all(words.map(async ({ audioId, ...word }) => ({
    ...word, audioUrl: await lessonAudioUrl(db, audioId, audioDir),
  }))) : undefined;
  const unavailable = questionView ? questionAvailability(questionView)
    : practice && questionAvailability(practice) ? questionAvailability(practice)
    : step?.demonstrate && !demonstration ? 'writing'
    : references.some((item) => item.audioUrl === null) || lines?.some((line) => line.audioUrl === null)
      || vocabulary?.some((word) => word.audioUrl === null) ? 'audio' : null;
  const next = courseLessons.find((item) => item.prerequisiteLessonIds.includes(lesson.id));

  return lessonSessionViewSchema.parse({
    id: row.id, lessonId: lesson.id, version: lesson.version, title: lesson.title, objective: lesson.objective,
    upgradeAvailable: canUpgrade(row, courseLessons.find((current) => current.id === lesson.id)!),
    phase, stepIndex: row.lessonStep, learningTotal: steps.length, round: row.lessonRound,
    step: step ? {
      id: step.id, kind: step.kind, title: step.title, text: step.text, references, demonstration, practice,
      practicePassed: row.lessonPracticePassed, lines, reading: step.reading, notice: step.notice,
      vocabulary: step.vocabulary ? vocabulary : undefined, reviewVocabulary: step.vocabulary ? undefined : vocabulary,
    } : null,
    question: questionView, answered: reps.filter((rep) => rep.status === 'answered').length, total: reps.length,
    unresolvedObjectiveIds: phase === 'learn' || phase === 'quiz' ? [] : missed,
    completedAt: row.completedAt?.toISOString() ?? null,
    nextLessonId: phase === 'passed' ? next?.id ?? null : null,
    chapterComplete: phase === 'passed' ? next?.chapterId !== lesson.chapterId : undefined,
    resultText: lesson.resultText,
    unavailable,
  });
}

export async function loadLessonCatalog(db: Tx, userId: string, now: Date = new Date()): Promise<LessonCatalogView> {
  const [sessions, dueStates] = await Promise.all([
    db.session.findMany({
      where: { userId, lessonId: { not: null } }, orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      select: { id: true, lessonId: true, lessonVersion: true, lessonPhase: true, completedAt: true },
    }),
    db.reviewState.findMany({
      where: { userId, dueAt: { lte: now } },
      select: { atomId: true, skill: true },
    }),
  ]);
  const duePairs = new Set(dueStates.map((item) => item.atomId + ':' + item.skill));
  const claimedPairs = new Set<string>();
  const passed = new Set(sessions.flatMap((row) =>
    row.lessonPhase === 'passed' && row.completedAt && row.lessonId && row.lessonVersion
      && getLessonDefinition(row.lessonId, row.lessonVersion) ? [row.lessonId] : []));
  return {
    id: pilotChapter.id, title: pilotChapter.title,
    lessons: courseLessons.map((lesson) => {
      const row = sessions.find((session) => session.lessonId === lesson.id
        && session.lessonVersion && getLessonDefinition(lesson.id, session.lessonVersion)
        && (!session.completedAt || session.lessonPhase === 'passed'));
      let dueReviewCount = 0;
      for (const item of lesson.reviews) {
        const pair = item.targetAtomId + ':' + item.skill;
        if (claimedPairs.has(pair)) continue;
        claimedPairs.add(pair);
        if (duePairs.has(pair)) dueReviewCount++;
      }
      return {
        id: lesson.id, title: lesson.title, objective: lesson.objective, quizSize: lesson.quiz.length,
        chapter: lesson.chapterTitle, chapterNumber: lesson.chapterNumber,
        prerequisiteLessonIds: [...lesson.prerequisiteLessonIds],
        status: passed.has(lesson.id) ? 'passed' : row && !row.completedAt ? 'in-progress'
          : lesson.prerequisiteLessonIds.every((id) => passed.has(id)) ? 'available' : 'locked',
        sessionId: row?.id ?? null,
        dueReviewCount,
      };
    }),
  };
}

function canUpgrade(row: LessonRow, current: LessonDefinition) {
  return !!row.lessonVersion && row.lessonVersion < current.version && !row.completedAt && row.lessonPhase === 'learn'
    && row.lessonStep === 0 && !row.lessonPracticePassed && !row.reps.length;
}

export async function startLesson(
  db: Db, userId: string, lessonId: string, capabilities: SessionCapabilities, now: Date, audioDir?: string,
  upgrade?: { upgradeFromVersion: number; sessionId: string },
): Promise<LessonSessionView> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const lesson = courseLessons.find((item) => item.id === lessonId);
    if (!lesson) throw new LessonError(404, 'lesson_not_found');
    const active = await tx.session.findFirst({ where: { userId, completedAt: null }, include });
    if (active && active.lessonId !== lessonId) throw new ActiveSessionError(active.id, active.lessonId ? 'lesson' : 'legacy');
    if (upgrade && active?.id !== upgrade.sessionId) throw new LessonError(409, 'lesson_step_changed');
    if (active && (!upgrade || active.lessonVersion !== upgrade.upgradeFromVersion || !canUpgrade(active, lesson))) return toView(tx, active, audioDir);
    if (!active) {
      const catalog = await loadLessonCatalog(tx, userId);
      const entry = catalog.lessons.find((item) => item.id === lessonId)!;
      if (entry.status === 'passed' && entry.sessionId) return toView(tx, await ownedLesson(tx, userId, entry.sessionId), audioDir);
      if (entry.status !== 'available') throw new LessonError(409, 'lesson_locked');
    }
    if (!capabilities.writing && lesson.quiz.some((item) => item.skill === 'write')) {
      throw new LessonError(409, 'writing_unavailable');
    }
    const writingNumbers = new Set(lesson.learningSteps.flatMap((step) => step.demonstrate ? [step.demonstrate] : []));
    const steps = [...lesson.learningSteps, ...lesson.corrections.flatMap((correction) => correction.steps)];
    const audioIds = lesson.chapterId === pilotChapter.id ? pilotNumbers.map((item) => item.audioId) : [...new Set([
      ...steps.flatMap((step) => [...(step.lines ?? []), ...(step.vocabulary ?? [])].map((item) => item.audioId)),
      ...[...lesson.quiz, ...lesson.reviews, ...steps.flatMap((step) => step.practice ? [step.practice] : []),
        ...lesson.corrections.map(({ question }) => question)]
        .flatMap((question) => 'audioId' in question && question.audioId ? [question.audioId] : []),
    ])];
    const targetIds = [...new Set(lesson.quiz.map((item) => item.targetAtomId))];
    const reviewAtoms = targetIds.flatMap((id) => {
      const atom = courseReviewAtoms.get(id);
      return atom ? [atom] : [];
    });
    if (reviewAtoms.length) await tx.atom.createMany({ data: reviewAtoms, skipDuplicates: true });
    const [audio, writing, targetCount] = await Promise.all([
      Promise.all(audioIds.map((id) => lessonAudioUrl(tx, id, audioDir))),
      Promise.all([...writingNumbers].map((number) => lessonWriting(tx, pilotNumbers[number - 1]!.characterId))),
      tx.atom.count({ where: { id: { in: targetIds } } }),
    ]);
    if (audio.some((url) => url === null)) throw new LessonError(409, 'audio_unavailable');
    if (writing.some((prompt) => prompt === null)) throw new LessonError(409, 'writing_unavailable');
    if (targetCount !== targetIds.length) {
      throw new LessonError(409, 'lesson_content_unavailable');
    }
    const row = active ? await tx.session.update({ where: { id: active.id }, data: { lessonVersion: lesson.version }, include }) : await tx.session.create({
      data: { userId, goalReps: DEFAULT_DAILY_GOAL, startedAt: now, lessonId, lessonVersion: lesson.version, lessonPhase: 'learn' },
      include,
    });
    return toView(tx, row, audioDir);
  }, transactionOptions);
}

export async function loadLessonSession(db: Db, userId: string, sessionId: string, audioDir?: string) {
  return toView(db, await ownedLesson(db, userId, sessionId), audioDir);
}

export async function checkLessonPractice(
  db: Db, userId: string, sessionId: string, input: LessonPracticeInput, audioDir?: string,
): Promise<{ correct: boolean; expected: string }> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const row = await ownedLesson(tx, userId, sessionId);
    const lesson = definition(row);
    const step = teachingSteps(row, lesson, unresolved(row, lesson))[row.lessonStep];
    if (row.lessonPhase !== input.expectedPhase || step?.id !== input.stepId || !step.practice) {
      throw new LessonError(409, 'lesson_step_changed');
    }
    const { correct, expected } = await gradeLessonQuestion(tx, step.practice, input.answer, audioDir);
    if (correct !== row.lessonPracticePassed) {
      await tx.session.update({ where: { id: row.id }, data: { lessonPracticePassed: correct } });
    }
    return { correct, expected };
  }, transactionOptions);
}

async function enqueueRound(tx: Tx, row: LessonRow, questions: readonly LessonQuestionDefinition[], round: number) {
  const position = row.reps.at(-1)?.position ?? -1;
  if (!questions.length) throw new LessonError(409, 'lesson_content_unavailable');
  await tx.rep.createMany({ data: questions.map((question, index) => ({
    sessionId: row.id, position: position + index + 1, atomId: question.targetAtomId, skill: question.skill,
    drill: lessonDrill(question), lessonQuestionId: question.id, lessonRound: round,
    lessonChoiceOrder: shuffledLessonChoices(question),
  })) });
}

export async function advanceLesson(
  db: Db, userId: string, sessionId: string, input: LessonAdvanceInput, now: Date, audioDir?: string,
): Promise<LessonSessionView> {
  return db.$transaction(async (tx) => {
    await lockUserForSession(tx, userId);
    const row = await ownedLesson(tx, userId, sessionId);
    const lesson = definition(row);
    if (row.lessonPhase !== input.expectedPhase) throw new LessonError(409, 'lesson_step_changed');
    const missed = unresolved(row, lesson);
    let data: Prisma.SessionUpdateInput;
    if (input.stepId !== null) {
      const steps = teachingSteps(row, lesson, missed);
      const step = steps[row.lessonStep];
      if (step?.id !== input.stepId) throw new LessonError(409, 'lesson_step_changed');
      if (step.practice && !row.lessonPracticePassed) throw new LessonError(409, 'lesson_practice_required');
      const currentView = await toView(tx, row, audioDir);
      if (currentView.unavailable) throw new LessonError(409, currentView.unavailable + '_unavailable');
      const index = row.lessonStep + 1;
      data = { lessonStep: index, lessonPracticePassed: false };
      if (index === steps.length) {
        const correction = row.lessonPhase === 'correction-learn';
        const questions = correction
          ? lesson.corrections.filter(({ question }) => missed.includes(question.objectiveId)).map(({ question }) => question)
          : lesson.quiz;
        await enqueueRound(tx, row, questions, row.lessonRound);
        data = { ...data, lessonStep: 0, lessonPhase: correction ? 'correction-quiz' : 'quiz' };
      }
    } else {
      if (input.round !== row.lessonRound) throw new LessonError(409, 'lesson_step_changed');
      const reps = row.reps.filter((rep) => rep.lessonRound === row.lessonRound);
      const ready = reps.length > 0 && reps.every((rep) => rep.status === 'answered');
      const phase = nextLessonPhase(input.expectedPhase, ready, missed.length);
      if (phase === input.expectedPhase) throw new LessonError(409, 'lesson_answers_required');
      data = {
        lessonPhase: phase, lessonStep: 0, lessonRound: phase === 'passed' ? row.lessonRound : row.lessonRound + 1,
        completedAt: phase === 'passed' ? now : null,
      };
    }
    const updated = await tx.session.update({ where: { id: row.id }, data, include });
    return toView(tx, updated, audioDir);
  }, transactionOptions);
}

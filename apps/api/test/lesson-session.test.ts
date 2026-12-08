import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lessonCatalogViewSchema, lessonSessionViewSchema, type LessonSessionView } from '@app/contracts';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { DEFAULT_USER_ID as userId } from '../src/fixtures/fixture-graph.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { pilotNumbers } from '../src/lesson/pilot.js';
import { courseLessons } from '../src/lesson/catalog.js';
import { testDb } from './db-helper.js';

const now = new Date('2026-11-18T02:00:00Z');
const first = 'first-numbers-1-1';
const second = 'first-numbers-1-2';
const third = 'first-numbers-1-3';
const startUrl = (id = first) => '/lessons/' + id + '/start';
const lessonUrl = (id: string) => '/lesson-sessions/' + id;
let audioDir: string;
let app: ReturnType<typeof buildApp>;
let clip: Buffer;

function expectedStatusesAfter(passedCount: number) {
  return courseLessons.map((_, index) => {
    if (index < passedCount) return 'passed';
    return index === passedCount ? 'available' : 'locked';
  });
}

beforeEach(async () => {
  await loadFixture(testDb);
  audioDir = await mkdtemp(join(tmpdir(), 'lesson-session-'));
  app = buildApp({ db: testDb, userId, now: () => now, audioDir });
  clip ??= execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=0.25',
    '-ar', '22050', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '160k', '-f', 'mp3', 'pipe:1',
  ]);
  await Promise.all(pilotNumbers.map(async (word) => {
    const basename = 'number_' + word.number;
    await writeFile(join(audioDir, basename + '.mp3'), clip);
    const strokeMedians = Array.from({ length: word.number }, (_, index) => [[100, 800 - index * 250], [900, 800 - index * 250]]);
    await testDb.atom.createMany({ data: [
      { id: word.audioId, kind: 'syllable', track: 'pinyin', form: word.pinyin, label: word.pinyin, pinyin: word.audioId.split(':')[1], audioBasename: basename },
      { id: word.characterId, kind: 'character', track: 'hanzi', form: word.glyph, label: word.glyph, meaning: word.name,
        strokePaths: strokeMedians.map((([a, b]) => 'M ' + a!.join(' ') + ' L ' + b!.join(' '))), strokeMedians },
    ] });
    await testDb.composition.create({ data: { parentId: word.audioId, childId: 'tone:3', layout: 'tone', slotIndex: 0, requiredSkills: ['hear'] } });
    await testDb.composition.create({ data: { parentId: word.characterId, childId: 'stroke:heng', layout: 'stroke-seq', slotIndex: 0, requiredSkills: ['write'] } });
  }));
});

afterEach(async () => {
  await app?.close();
  if (audioDir) await rm(audioDir, { recursive: true, force: true });
});

const post = (url: string, payload: object = {}) => app.inject({ method: 'POST', url, payload });
async function start(id = first) {
  const response = await post(startUrl(id));
  expect(response.statusCode, response.body).toBe(201);
  return lessonSessionViewSchema.parse(response.json());
}

it('offers the vocabulary opening on explicit upgrade and preserves a progressed v1 lesson', async () => {
  const lessonId = 'notice-board-1-1';
  const row = await testDb.session.create({ data: { userId, goalReps: 40, lessonId, lessonVersion: 1, lessonPhase: 'learn' } });
  expect((await start(lessonId)).step?.id).toBe('listen');
  const upgrade = () => post(startUrl(lessonId), { upgradeFromVersion: 1, sessionId: row.id });
  const updated = await upgrade();
  expect(updated.statusCode, updated.body).toBe(201);
  expect(updated.json()).toMatchObject({ id: row.id, version: 2, step: { id: 'calendar' } });
  expect(updated.json().step.vocabulary.map((word: { text: string }) => word.text)).toEqual(['今天', '明天']);
  expect(updated.json().step.lines).toBeUndefined();
  expect((await upgrade()).json().id).toBe(row.id);
  await testDb.session.update({ where: { id: row.id }, data: { lessonVersion: 1, lessonStep: 1 } });
  expect((await upgrade()).json()).toMatchObject({ version: 1, step: { id: 'example' } });
  expect((await app.inject('/lessons')).json().lessons.find((entry: { id: string }) => entry.id === lessonId)).toMatchObject({ status: 'in-progress', sessionId: row.id });
  expect(await testDb.rep.count()).toBe(0);
});

async function learn(view: LessonSessionView) {
  while (view.step) {
    const { step, id, phase } = view;
    if (step.practice) {
      const number = Number(step.id.split('-').at(-1));
      const answer = step.practice.presentation === 'write-character'
        ? { kind: 'writing-self-check', strokes: [[[300, 420], [350, 430]]], correct: true }
        : { kind: 'choice', choiceId: step.practice.presentation.endsWith('-character')
          ? pilotNumbers[number - 1]!.characterId : 'n' + number };
      const checked = await post(lessonUrl(id) + '/practice', { stepId: step.id, expectedPhase: phase, answer });
      expect(checked.statusCode, checked.body).toBe(200);
      expect(checked.json().correct).toBe(true);
    }
    const advanced = await post(lessonUrl(id) + '/advance', { stepId: step.id, expectedPhase: phase });
    expect(advanced.statusCode, advanced.body).toBe(200);
    view = lessonSessionViewSchema.parse(advanced.json());
  }
  return view;
}

it('keeps one active lesson across simultaneous starts and reports it instead of opening a legacy session', async () => {
  const catalog = await app.inject('/lessons');
  expect(catalog.statusCode).toBe(200);
  expect(lessonCatalogViewSchema.parse(catalog.json()).lessons.map(({ status }) => status))
    .toEqual(expectedStatusesAfter(0));
  expect(await testDb.session.count()).toBe(0);
  expect((await post(startUrl(second))).statusCode).toBe(409);
  const [left, right] = await Promise.all([start(), start()]);
  expect(left.id).toBe(right.id);
  expect(await testDb.session.count()).toBe(1);
  const conflict = await post('/sessions');
  expect(conflict.statusCode).toBe(409);
  expect(conflict.json()).toMatchObject({ error: 'active_session', sessionId: left.id, kind: 'lesson' });
  expect((await app.inject('/sessions/current')).statusCode).toBe(409);
  expect((await app.inject('/sessions/current/summary')).json()).toMatchObject({ id: left.id, lessonId: first });
  expect((await post('/sessions/' + left.id + '/complete')).statusCode).toBe(409);
  expect(await testDb.session.findUnique({ where: { id: left.id } })).toMatchObject({ completedAt: null });
});

it('does not let empty graph practice occupy the active-session slot', async () => {
  const atoms = await testDb.atom.findMany({ take: 8, orderBy: { id: 'asc' } });
  await testDb.session.create({ data: {
    userId, goalReps: 40, startedAt: now, completedAt: now,
    reps: { create: atoms.map((atom, position) => ({ atomId: atom.id, position, drill: 'recognize-choice',
      skill: 'recognize', isNew: true })) },
  } });
  const empty = await post('/sessions');
  expect(empty.statusCode, empty.body).toBe(201);
  expect(empty.json().counts.pending).toBe(0);
  expect((await app.inject('/sessions/current/summary')).statusCode).toBe(404);
  expect((await start()).phase).toBe('learn');
});

it('preserves the active legacy session and rejects cross-learner lesson reads', async () => {
  const legacy = await testDb.session.create({ data: { userId, goalReps: 40, startedAt: now } });
  const response = await post(startUrl());
  expect(response.statusCode).toBe(409);
  expect(response.json()).toMatchObject({ error: 'active_session', sessionId: legacy.id, kind: 'legacy' });
  expect((await app.inject('/sessions/current/summary')).json()).toEqual({ id: legacy.id, pendingReps: 0 });
  expect((await app.inject(lessonUrl(legacy.id))).statusCode).toBe(404);
  const outsider = await testDb.user.create({ data: { id: 'other-learner' } });
  const next = await testDb.session.create({ data: { userId: outsider.id, goalReps: 40,
    lessonId: first, lessonVersion: 1, lessonPhase: 'learn' } });
  expect((await app.inject(lessonUrl(next.id))).statusCode).toBe(404);
});

it('requires current teaching steps and correct supported practice before storing quiz questions', async () => {
  const initial = await start();
  const url = lessonUrl(initial.id);
  const stepId = initial.step!.id;
  const advance = (id: string) => post(url + '/advance', { expectedPhase: 'learn', stepId: id });
  expect((await advance('wrong-step')).statusCode).toBe(409);
  const [firstAdvance, duplicateAdvance] = await Promise.all([advance(stepId), advance(stepId)]);
  expect([firstAdvance.statusCode, duplicateAdvance.statusCode].sort()).toEqual([200, 409]);
  expect((await app.inject(url)).json().stepIndex).toBe(1);
  let view = lessonSessionViewSchema.parse((await app.inject(url)).json());
  while (view.step && !view.step.practice) view = lessonSessionViewSchema.parse((await advance(view.step.id)).json());
  const practiceStep = view.step!.id;
  const attempt = { expectedPhase: 'learn', stepId: practiceStep, answer: { kind: 'choice', choiceId: 'n3' } };
  expect((await post(url + '/practice', { ...attempt, correct: true })).statusCode).toBe(400);
  expect((await post(url + '/practice', { ...attempt,
    answer: { kind: 'writing-self-check', strokes: [[[300, 420], [350, 430]]], correct: true },
  })).statusCode).toBe(400);
  expect((await post(url + '/practice', attempt)).json().correct).toBe(false);
  expect((await advance(practiceStep)).statusCode).toBe(409);
  expect(await testDb.rep.count()).toBe(0);
  expect(await testDb.reviewState.count()).toBe(0);
  view = await learn(view);
  expect(view).toMatchObject({ phase: 'quiz', answered: 0, total: 6, step: null });
  expect(view.question?.choices).toHaveLength(3);
  const resumed = (await app.inject(url)).json();
  expect(resumed.question).toEqual(view.question);
});

it('keeps required audio questions pending when the MP3 disappears', async () => {
  const view = await learn(await start());
  await rm(join(audioDir, 'number_1.mp3'));
  const url = lessonUrl(view.id);
  expect((await app.inject(url)).json()).toMatchObject({ phase: 'quiz', unavailable: 'audio', answered: 0 });
  const submit = await post('/sessions/' + view.id + '/reps/' + view.question!.repId, { answer: { kind: 'choice', choiceId: 'n1' } });
  expect(submit.statusCode).toBe(409);
  expect((await testDb.rep.findUnique({ where: { id: view.question!.repId! } }))?.status).toBe('pending');
  expect(await testDb.reviewState.count()).toBe(0);
});

it('requires an explicitly started corrective round and preserves the initial miss', async () => {
  let view = await learn(await start());
  const url = lessonUrl(view.id);
  const answer = (choiceId: string) => post('/sessions/' + view.id + '/reps/' + view.question!.repId, { answer: { kind: 'choice', choiceId } });
  const atRoundEnd = () => post(url + '/advance', { expectedPhase: view.phase, stepId: null, round: view.round });
  expect((await atRoundEnd()).statusCode).toBe(409);
  const order = ['n2', 'n2', 'n3', 'n2', 'n1', 'n3'];
  const firstRep = view.question!.repId!;
  for (const [i, choice] of order.entries()) {
    if (i === 0) {
      expect((await answer('unknown')).statusCode).toBe(400);
      const target = '/sessions/' + view.id + '/reps/' + view.question!.repId;
      expect((await post(target, { answer: { kind: 'text', text: '1' } })).statusCode).toBe(400);
      expect((await post(target, { answer: { kind: 'choice', choiceId: 'n1' }, correct: true })).statusCode).toBe(400);
      const secondRep = await testDb.rep.findFirstOrThrow({ where: { sessionId: view.id, position: 1 } });
      expect((await post('/sessions/' + view.id + '/reps/' + secondRep.id, { answer: { kind: 'choice', choiceId: 'n2' } })).statusCode).toBe(409);
      const concurrent = await Promise.all([answer(choice), answer(choice)]);
      expect(concurrent.map(({ statusCode }) => statusCode).sort()).toEqual([200, 409]);
      const receipt = await app.inject('/sessions/' + view.id + '/reps/' + firstRep);
      expect(receipt.json()).toMatchObject({ status: 'answered', correct: false });
      expect(await testDb.reviewState.count()).toBe(1);
    } else {
      const response = await answer(choice);
      expect(response.statusCode, response.body).toBe(200);
    }
    view = lessonSessionViewSchema.parse((await app.inject(url)).json());
  }
  view = lessonSessionViewSchema.parse((await atRoundEnd()).json());
  expect(view).toMatchObject({ phase: 'correction-learn', unresolvedObjectiveIds: ['hear-1'] });
  const correction = async (choice: string) => {
    while (view.step) {
      const stepId = view.step.id;
      if (view.step.practice) {
        expect((await post(url + '/practice', { expectedPhase: view.phase, stepId, answer: { kind: 'choice', choiceId: 'n1' } })).json().correct).toBe(true);
      }
      view = lessonSessionViewSchema.parse((await post(url + '/advance', { expectedPhase: view.phase, stepId })).json());
    }
    expect(view.total).toBe(1);
    expect((await answer(choice)).statusCode).toBe(200);
    return lessonSessionViewSchema.parse((await atRoundEnd()).json());
  };
  view = await correction('n3');
  expect(view.phase).toBe('correction-learn');
  view = await correction('n1');
  expect(view.phase).toBe('passed');
  expect((await testDb.rep.findUnique({ where: { id: firstRep } }))?.correct).toBe(false);
  const after = await app.inject('/lessons');
  expect(after.json().lessons.map(({ status }: { status: string }) => status)).toEqual(expectedStatusesAfter(1));
  expect((await start(second)).phase).toBe('learn');
});

it('offers all nine taught pairs for review without granting graph mastery or spending legacy budget', async () => {
  const orders = [
    ['n1', 'n2', 'n3', 'n2', 'n1', 'n3'],
    ['n3', 'n1', 'n2', 'character:u4e8c'],
    [null, null, null, 'character:u4e8c', 'character:u4e00'],
  ];
  for (const [index, id] of [first, second, third].entries()) {
    if (id === third) {
      const unavailable = await post(startUrl(id), { capabilities: { writing: false } });
      expect(unavailable.statusCode).toBe(409);
      expect(unavailable.json().error).toBe('writing_unavailable');
    }
    let view = await learn(await start(id));
    const url = lessonUrl(view.id);
    for (const choiceId of orders[index]!) {
      const question = view.question!;
      const answer = choiceId === null
        ? { kind: 'writing-self-check', strokes: [[[300, 420], [350, 430]]], correct: true }
        : { kind: 'choice', choiceId };
      const result = await post('/sessions/' + view.id + '/reps/' + question.repId, { answer });
      expect(result.statusCode, result.body).toBe(200);
      expect(result.json().correct).toBe(true);
      view = lessonSessionViewSchema.parse((await app.inject(url)).json());
    }
    const pass = await post(url + '/advance', { expectedPhase: 'quiz', stepId: null, round: 0 });
    expect(pass.json().phase).toBe('passed');
  }
  expect(await testDb.reviewState.count()).toBe(9);
  expect(await testDb.reviewState.count({ where: { verifiedSuccesses: { gt: 1 } } })).toBe(0);
  expect(await testDb.rep.count({ where: { skill: 'write', status: 'answered', provenance: 'self_reported' } })).toBe(3);
  expect(await testDb.reviewState.count({ where: { skill: 'write', verifiedSuccesses: 0 } })).toBe(3);
  expect(await testDb.reviewState.count({ where: { atomId: { in: ['stroke:heng', 'tone:3'] } } })).toBe(0);
  const beforeDue = (await app.inject('/lessons')).json().lessons as { id: string; dueReviewCount?: number }[];
  expect(beforeDue.filter((item) => [first, second, third].includes(item.id)).map((item) => item.dueReviewCount)).toEqual([0, 0, 0]);
  await testDb.reviewState.updateMany({ data: { dueAt: now } });
  const afterDue = (await app.inject('/lessons')).json().lessons as { id: string; dueReviewCount?: number }[];
  expect(afterDue.filter((item) => [first, second, third].includes(item.id)).map((item) => item.dueReviewCount)).toEqual([3, 3, 3]);
  expect(afterDue.find((item) => item.id === 'introductions-1-1')?.dueReviewCount).toBe(0);
  const stats = await app.inject('/stats');
  expect(stats.json()).toMatchObject({ overdueCount: 9, newBudget: 8 });
  const review = await post('/sessions', { reviewOnly: true, capabilities: { guided: true } });
  expect(review.statusCode, review.body).toBe(201);
  const view = review.json();
  expect(view.reps).toHaveLength(9);
  expect(view.reps.every((rep: { isNew: boolean; lessonId?: string; lessonQuestion?: unknown }) => !rep.isNew && rep.lessonId && rep.lessonQuestion)).toBe(true);
  const rep = view.reps.find((item: { skill: string }) => item.skill === 'hear');
  expect(rep.lessonId).toBe(first);
  expect(rep.lessonQuestion.presentation).toBe('audio-quantity');
  const correct = pilotNumbers.find((word) => word.audioId === rep.atom.id)!.number;
  const wrong = correct === 1 ? 'n2' : 'n1';
  const response = await post('/sessions/' + view.id + '/reps/' + rep.id, { answer: { kind: 'choice', choiceId: wrong } });
  expect(response.statusCode, response.body).toBe(200);
  expect(response.json().correct).toBe(false);
  const retry = await testDb.rep.findUniqueOrThrow({ where: { retryOfId: rep.id } });
  expect(retry.lessonQuestionId).toBe(rep.lessonQuestion.id);
  expect(retry.lessonChoiceOrder).toEqual(rep.lessonQuestion.choices.map(({ id }: { id: string }) => id));
  expect((await app.inject('/lessons')).json().lessons.map(({ status }: { status: string }) => status))
    .toEqual(expectedStatusesAfter(3));
});

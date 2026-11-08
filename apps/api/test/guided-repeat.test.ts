import { expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { advanceGuidedPhase, currentSession, startSession } from '../src/session/session-service.js';
import { submitRep } from '../src/session/rep-service.js';
import { testDb } from './db-helper.js';

it('adds one later quiz rep for an incorrect answer, even after retries', async () => {
  await loadFixture(testDb);
  const session = await startSession(testDb, DEFAULT_USER_ID, new Date('2026-10-18T10:00:00Z'), undefined, { writing: true, guided: true });
  const rep = session.reps.find((item) => item.drill === 'recognize-choice')!;
  for (const phase of ['learn', 'example', 'practice'] as const) await advanceGuidedPhase(testDb, DEFAULT_USER_ID, session.id, rep.id, phase);
  const now = new Date('2026-10-18T10:01:00Z');
  await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, { answer: { kind: 'choice', choiceId: 'wrong' } }, now);
  await expect(submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, { answer: { kind: 'choice', choiceId: 'wrong' } }, now)).rejects.toThrow('rep already answered');
  expect(await testDb.rep.count({ where: { retryOfId: rep.id } })).toBe(1);
  const refreshed = await currentSession(testDb, DEFAULT_USER_ID);
  const retry = refreshed!.reps.find((item) => item.atom.id === rep.atom.id && item.skill === rep.skill && item.id !== rep.id);
  expect(retry).toMatchObject({ isNew: false, guidedPhase: 'quiz' });
  expect(retry!.position).toBeGreaterThan(Math.max(...session.reps.map((item) => item.position)));
  await submitRep(testDb, DEFAULT_USER_ID, session.id, retry!.id, { answer: { kind: 'choice', choiceId: 'wrong' } }, now);
  expect((await currentSession(testDb, DEFAULT_USER_ID))!.reps.filter((item) => item.atom.id === rep.atom.id && item.skill === rep.skill)).toHaveLength(0);
});

it('grades a retry after the revealed answer without changing review state or mastery evidence', async () => {
  await loadFixture(testDb);
  const session = await startSession(testDb, DEFAULT_USER_ID, new Date('2026-10-18T10:00:00Z'), undefined, { writing: true, guided: true });
  const rep = session.reps.find((item) => item.drill === 'recognize-choice')!;
  for (const phase of ['learn', 'example', 'practice'] as const) await advanceGuidedPhase(testDb, DEFAULT_USER_ID, session.id, rep.id, phase);
  await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, { answer: { kind: 'choice', choiceId: 'wrong' } }, new Date('2026-10-18T10:01:00Z'));
  const pair = { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill };
  const before = await testDb.reviewState.findFirstOrThrow({ where: pair });
  const retry = await testDb.rep.findFirstOrThrow({ where: { retryOfId: rep.id } });
  const result = await submitRep(testDb, DEFAULT_USER_ID, session.id, retry.id, { answer: { kind: 'choice', choiceId: rep.atom.id } }, new Date('2026-10-18T10:02:00Z'));
  expect(result.correct).toBe(true);
  expect(result.newlyUnlocked).toEqual([]);
  expect(await testDb.rep.findUniqueOrThrow({ where: { id: retry.id } })).toMatchObject({ status: 'answered', correct: true });
  expect(await testDb.reviewState.findFirstOrThrow({ where: pair })).toEqual(before);
});

it('serializes simultaneous wrong submissions into exactly one retry', async () => {
  await loadFixture(testDb);
  const session = await startSession(testDb, DEFAULT_USER_ID, new Date('2026-10-18T10:00:00Z'), undefined, { writing: true, guided: true });
  const rep = session.reps.find((item) => item.drill === 'recognize-choice')!;
  for (const phase of ['learn', 'example', 'practice'] as const) await advanceGuidedPhase(testDb, DEFAULT_USER_ID, session.id, rep.id, phase);
  const answer = { answer: { kind: 'choice' as const, choiceId: 'wrong' } };
  const outcomes = await Promise.allSettled([
    submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, answer, new Date()),
    submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, answer, new Date()),
  ]);
  expect(outcomes.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
  expect(outcomes.filter((result) => result.status === 'rejected')).toHaveLength(1);
  expect(await testDb.rep.count({ where: { retryOfId: rep.id } })).toBe(1);
});

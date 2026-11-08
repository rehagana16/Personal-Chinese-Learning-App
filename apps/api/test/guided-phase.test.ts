import { expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { advanceGuidedPhase, currentSession, startSession } from '../src/session/session-service.js';
import { previewGuidedPractice, submitRep } from '../src/session/rep-service.js';
import { testDb } from './db-helper.js';

it('persists each guided step without grading and rejects quiz submission until ready', async () => {
  await loadFixture(testDb);
  const session = await startSession(testDb, DEFAULT_USER_ID, new Date('2026-10-18T10:00:00Z'), undefined, { writing: true, guided: true });
  const rep = session.reps.find((item) => item.isNew)!;
  await expect(submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
    { answer: { kind: 'choice', choiceId: rep.atom.id } }, new Date())).rejects.toThrow('guided practice incomplete');
  expect(await Promise.all([
    advanceGuidedPhase(testDb, DEFAULT_USER_ID, session.id, rep.id, 'learn'),
    advanceGuidedPhase(testDb, DEFAULT_USER_ID, session.id, rep.id, 'learn'),
  ])).toEqual(['example', 'example']);
  expect((await currentSession(testDb, DEFAULT_USER_ID))?.reps.find((item) => item.id === rep.id)?.guidedPhase).toBe('example');
  expect(await advanceGuidedPhase(testDb, DEFAULT_USER_ID, session.id, rep.id, 'example')).toBe('practice');
  const preview = await previewGuidedPractice(testDb, DEFAULT_USER_ID, session.id, rep.id, { kind: 'choice', choiceId: rep.atom.id });
  expect(preview.correct).toBe(true);
  expect((await previewGuidedPractice(testDb, DEFAULT_USER_ID, session.id, rep.id, { kind: 'choice', choiceId: 'wrong' })).correct).toBe(false);
  expect(await testDb.reviewState.count()).toBe(0);
  expect(await advanceGuidedPhase(testDb, DEFAULT_USER_ID, session.id, rep.id, 'practice')).toBe('quiz');
  expect(await testDb.reviewState.count()).toBe(0);
  expect(await testDb.rep.count({ where: { status: 'answered' } })).toBe(0);
  await expect(advanceGuidedPhase(testDb, 'other-user', session.id, rep.id, 'learn')).rejects.toThrow('rep not found');
});

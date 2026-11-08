import { expect, it } from 'vitest';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { loadGuidedSummary } from '../src/session/session-service.js';
import { testDb } from './db-helper.js';

it('summarizes introduced items and the latest failed skill without inventing mastery', async () => {
  await loadFixture(testDb);
  const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40, guided: true, completedAt: new Date(), reps: { create: [
    { position: 0, atomId: 'stroke:heng', skill: 'recognize', drill: 'recognize-choice', isNew: true, guidedPhase: 'quiz', status: 'answered', correct: false },
    { position: 1, atomId: 'stroke:pie', skill: 'recognize', drill: 'recognize-choice', isNew: true, guidedPhase: 'learn' },
  ] } } });
  const summary = await loadGuidedSummary(testDb, DEFAULT_USER_ID, session.id);
  expect(summary?.introduced.map((item) => item.id)).toEqual(['stroke:heng']);
  expect(summary?.practiceAgain).toEqual([expect.objectContaining({ id: 'stroke:heng', skill: 'recognize' })]);
  expect(await loadGuidedSummary(testDb, 'other', session.id)).toBeNull();
  await testDb.rep.create({ data: { sessionId: session.id, position: 2, atomId: 'stroke:heng', skill: 'recognize', drill: 'recognize-choice', status: 'answered', correct: true } });
  expect((await loadGuidedSummary(testDb, DEFAULT_USER_ID, session.id))?.practiceAgain).toEqual([]);
});

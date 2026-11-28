import { expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

it('preserves old-format writes and constrains authored questions by session and round', async () => {
  await loadFixture(testDb);
  const sessionId = 'legacy-session';
  const startedAt = new Date('2026-11-01T10:00:00Z');
  await testDb.$executeRaw`INSERT INTO "Session" (id, "userId", "goalReps", "startedAt") VALUES (${sessionId}, ${DEFAULT_USER_ID}, 40, ${startedAt})`;
  await testDb.$executeRaw`INSERT INTO "Rep" (id, "sessionId", position, "atomId", skill, drill, status, correct, rating, provenance, "answeredAt")
    VALUES ('old-answer', ${sessionId}, 0, 'stroke:heng', 'write', 'write-strokes', 'answered', true, 'good', 'verified', ${startedAt}),
    ('old-pending', ${sessionId}, 1, 'stroke:shu', 'write', 'write-strokes', 'pending', NULL, NULL, NULL, NULL)`;
  await testDb.reviewState.create({ data: { userId: DEFAULT_USER_ID, atomId: 'stroke:heng',
    skill: 'write', verifiedSuccesses: 2, intervalDays: 5, reps: 2, dueAt: startedAt } });
  const before = await testDb.reviewState.findMany();
  const content = await testDb.contentVersion.findMany();
  const atoms = await testDb.atom.findMany({ orderBy: { id: 'asc' } });
  const session = await testDb.session.findUniqueOrThrow({
    where: { id: sessionId }, include: { reps: { orderBy: { position: 'asc' } } },
  });
  expect(session).toMatchObject({
    id: sessionId, startedAt, completedAt: null, lessonId: null, lessonVersion: null,
    lessonPhase: null, lessonStep: 0, lessonPracticePassed: false, lessonRound: 0,
  });
  expect(session.reps).toMatchObject([
    { id: 'old-answer', correct: true, rating: 'good', provenance: 'verified', answeredAt: startedAt,
      lessonQuestionId: null, lessonRound: null, lessonChoiceOrder: [] },
    { id: 'old-pending', status: 'pending', lessonQuestionId: null, lessonRound: null, lessonChoiceOrder: [] },
  ]);
  const item = { sessionId, atomId: 'stroke:heng', skill: 'write', drill: 'write-strokes', lessonQuestionId: 'q1' };
  await testDb.rep.create({ data: { ...item, position: 2, lessonRound: 0 } });
  await expect(testDb.rep.create({ data: { ...item, position: 3, lessonRound: 0 } })).rejects.toMatchObject({ code: 'P2002' });
  await testDb.rep.create({ data: { ...item, position: 3, lessonRound: 1 } });
  expect(await testDb.reviewState.findMany()).toEqual(before);
  expect(await testDb.contentVersion.findMany()).toEqual(content);
  expect(await testDb.atom.findMany({ orderBy: { id: 'asc' } })).toEqual(atoms);
});

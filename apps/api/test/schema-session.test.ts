import { describe, expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

describe('Session and Rep tables', () => {
  it('stores a session with ordered pending reps', async () => {
    await loadFixture(testDb);

    const session = await testDb.session.create({
      data: {
        userId: DEFAULT_USER_ID,
        goalReps: 40,
        reps: {
          create: [
            { position: 0, atomId: 'stroke:heng', skill: 'write', drill: 'recall-text', isNew: true },
            { position: 1, atomId: 'stroke:shu', skill: 'write', drill: 'recall-text', isNew: true },
          ],
        },
      },
      include: { reps: { orderBy: { position: 'asc' } } },
    });

    expect(session.completedAt).toBeNull();
    expect(session.reps).toHaveLength(2);
    expect(session.reps[0]).toMatchObject({ position: 0, status: 'pending', correct: null });
  });

  it('refuses two reps at the same position in one session', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40 } });

    await testDb.rep.create({
      data: { sessionId: session.id, position: 0, atomId: 'stroke:heng', skill: 'write', drill: 'recall-text' },
    });

    await expect(
      testDb.rep.create({
        data: { sessionId: session.id, position: 0, atomId: 'stroke:shu', skill: 'write', drill: 'recall-text' },
      }),
    ).rejects.toThrow();
  });

  it('carries the new FSRS columns on review state', async () => {
    await loadFixture(testDb);

    const state = await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'stroke:heng', skill: 'write' },
    });

    expect(state).toMatchObject({ fsrsState: 0, learningSteps: 0, lastReviewAt: null });
  });

  it('deletes reps when their session goes away', async () => {
    await loadFixture(testDb);

    const session = await testDb.session.create({
      data: {
        userId: DEFAULT_USER_ID,
        goalReps: 40,
        reps: { create: [{ position: 0, atomId: 'stroke:heng', skill: 'write', drill: 'recall-text' }] },
      },
    });

    await testDb.session.delete({ where: { id: session.id } });

    expect(await testDb.rep.count()).toBe(0);
  });
});

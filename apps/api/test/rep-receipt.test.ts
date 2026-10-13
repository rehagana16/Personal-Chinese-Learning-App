import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import * as media from '../src/media/routes.js';
import { testDb } from './db-helper.js';

const now = new Date('2026-10-01T12:00:00.000Z');
const app = (userId = DEFAULT_USER_ID) => buildApp({ db: testDb, userId });

describe('GET /sessions/:id/reps/:repId', () => {
  it('reads persisted pending, answered, and skipped outcomes, including after completion', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: {
      userId: DEFAULT_USER_ID, goalReps: 40,
      reps: { create: [
        { atomId: 'stroke:heng', position: 0, skill: 'write', drill: 'write-strokes' },
        { atomId: 'stroke:shu', position: 1, skill: 'recognize', drill: 'recognize-choice',
          status: 'answered', correct: true, rating: 'good', provenance: 'verified', answeredAt: now },
        { atomId: 'initial:x', position: 2, skill: 'hear', drill: 'recall-text', status: 'skipped' },
      ] },
    }, include: { reps: true } });
    const [pendingRep, answeredRep, skippedRep] = session.reps;
    const receipt = (repId: string) => app().inject({ method: 'GET',
      url: `/sessions/${session.id}/reps/${repId}` });

    const pending = await receipt(pendingRep!.id);
    const answered = await receipt(answeredRep!.id);
    const skipped = await receipt(skippedRep!.id);
    expect(pending.json()).toMatchObject({ status: 'pending', correct: null, answeredAt: null });
    expect(answered.json()).toMatchObject({ sessionId: session.id, repId: answeredRep!.id,
      status: 'answered', correct: true, rating: 'good', provenance: 'verified',
      answeredAt: now.toISOString(), sessionCompletedAt: null });
    expect(answered.json()).not.toHaveProperty('expected');
    expect(answered.json()).not.toHaveProperty('newlyUnlocked');
    expect(skipped.json()).toMatchObject({ status: 'skipped', correct: null, answeredAt: null });

    await testDb.session.update({ where: { id: session.id }, data: { completedAt: now } });
    expect((await receipt(answeredRep!.id)).json().sessionCompletedAt).toBe(now.toISOString());
    expect((await receipt(pendingRep!.id)).json()).toMatchObject({
      status: 'pending', sessionCompletedAt: now.toISOString(),
    });
  });

  it('gives the same 404 for missing and foreign-owned reps or sessions', async () => {
    await loadFixture(testDb);
    await testDb.user.create({ data: { id: 'user:other' } });
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40,
      reps: { create: { atomId: 'stroke:heng', position: 0, skill: 'write', drill: 'write-strokes' } } },
    include: { reps: true } });
    for (const [userId, sessionId, repId] of [
      [DEFAULT_USER_ID, session.id, 'missing'],
      [DEFAULT_USER_ID, 'missing', session.reps[0]!.id],
      ['user:other', session.id, session.reps[0]!.id],
    ]) {
      const foreign = await app(userId).inject({ method: 'GET',
        url: `/sessions/${sessionId}/reps/${repId}` });
      expect(foreign.statusCode).toBe(404);
      expect(foreign.json()).toEqual({ error: 'rep_not_found' });
    }
  });
});

describe('GET /sessions/current/summary', () => {
  it('finds latest owned open session and preserves every pending row', async () => {
    await loadFixture(testDb);
    await testDb.user.create({ data: { id: 'user:other' } });
    await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40,
      startedAt: new Date('2026-09-30T00:00:00Z') } });
    const open = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40,
      startedAt: now, reps: { create: [
        { atomId: 'stroke:heng', position: 0, skill: 'write', drill: 'recall-text' },
        { atomId: 'initial:x', position: 1, skill: 'hear', drill: 'recall-text' },
        { atomId: 'stroke:shu', position: 2, skill: 'recognize', drill: 'recognize-choice',
          status: 'skipped' },
      ] } } });
    await testDb.session.create({ data: { userId: 'user:other', goalReps: 40,
      startedAt: new Date('2026-10-02T00:00:00Z') } });
    const repsBeforeSummary = await testDb.rep.findMany({ where: { sessionId: open.id },
      orderBy: { position: 'asc' } });
    const audioChecks = vi.spyOn(media, 'hasUsableAudio');
    const summarySession = await app().inject({ method: 'GET', url: '/sessions/current/summary' });
    const summaryAudioChecks = audioChecks.mock.calls.length;
    audioChecks.mockRestore();
    const repsAfterSummary = await testDb.rep.findMany({ where: { sessionId: open.id },
      orderBy: { position: 'asc' } });
    expect(summarySession.statusCode).toBe(200);
    expect(summarySession.json()).toEqual({ id: open.id, pendingReps: 2 });
    expect(repsAfterSummary).toEqual(repsBeforeSummary);
    expect(summaryAudioChecks).toBe(0);
    expect(JSON.stringify(summarySession.json())).not.toContain('strokeMedians');
    expect((await app('user:other').inject({ method: 'GET',
      url: '/sessions/current/summary' })).json()).toEqual({ id: expect.any(String), pendingReps: 0 });
  });

  it('returns no_open_session for no owned open session', async () => {
    await loadFixture(testDb);
    const response = await app().inject({ method: 'GET', url: '/sessions/current/summary' });
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: 'no_open_session' });
  });
});

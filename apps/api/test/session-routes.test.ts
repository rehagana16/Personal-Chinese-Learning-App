import type { SessionView } from '@app/contracts';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');

function app(userId = DEFAULT_USER_ID) {
  return buildApp({ db: testDb, userId, now: () => NOW });
}

async function openSession() {
  const response = await app().inject({ method: 'POST', url: '/sessions' });
  expect(response.statusCode).toBe(201);
  return response.json() as SessionView;
}

function recallRep(session: SessionView) {
  const rep = session.reps.find((candidate) => candidate.drill === 'write-strokes');
  if (rep === undefined) throw new Error('expected a recall rep');
  return rep;
}

describe('POST /sessions', () => {
  it('validates capabilities and excludes writing from new queues', async () => {
    await loadFixture(testDb);
    const invalid = await app().inject({ method: 'POST', url: '/sessions',
      payload: { capabilities: { writing: false, bypass: true } } });
    expect(invalid.statusCode).toBe(400);
    expect(await testDb.session.count()).toBe(0);
    const response = await app().inject({ method: 'POST', url: '/sessions',
      payload: { capabilities: { writing: false } } });
    expect(response.statusCode).toBe(201);
    expect(response.json<SessionView>().reps.every(rep => rep.skill !== 'write')).toBe(true);
  });

  it('upgrades a directly submitted legacy write before grading and rejects injected sources', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40,
      reps: { create: { atomId: 'stroke:heng', position: 0, skill: 'write', drill: 'recall-text' } } },
      include: { reps: true } });
    const rep = session.reps[0]!;
    const url = `/sessions/${session.id}/reps/${rep.id}`;
    const invalid = await app().inject({ method: 'POST', url,
      payload: { answer: { kind: 'strokes', strokes: [[[100,500],[900,500]]], ownerAtomId: 'stroke:heng' } } });
    expect(invalid.statusCode).toBe(400);
    expect(await testDb.reviewState.count()).toBe(0);
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).drill).toBe('recall-text');
    const atom = await testDb.atom.findUniqueOrThrow({ where: { id: rep.atomId } });
    const response = await app().inject({ method: 'POST', url,
      payload: { answer: { kind: 'text', text: atom.form } } });
    expect(response.statusCode).toBe(200);
    expect(response.json().correct).toBe(false);
    expect((await testDb.reviewState.findFirstOrThrow()).verifiedSuccesses).toBe(0);
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).drill).toBe('write-strokes');
  });

  it('creates a session with a queue and the configured goal', async () => {
    await loadFixture(testDb);
    const session = await openSession();

    expect(session).toMatchObject({ goalReps: 40, completedAt: null });
    expect(session.reps.length).toBeGreaterThan(0);
    expect(session.reps[0]).toMatchObject({ id: expect.any(String), atom: { id: expect.any(String) } });
  });

  it('returns the open session with 201 instead of creating a second', async () => {
    await loadFixture(testDb);
    const first = await openSession();
    const second = await openSession();

    expect(second.id).toBe(first.id);
    expect(await testDb.session.count()).toBe(1);
  });
});

describe('GET /sessions/current', () => {
  it('returns 404 when no session is open', async () => {
    await loadFixture(testDb);
    const response = await app().inject({ method: 'GET', url: '/sessions/current' });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: 'no_open_session' });
  });

  it('resumes only pending reps and respects user ownership', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const answer = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'strokes', strokes: rep.writing!.medians } },
    });
    expect(answer.statusCode).toBe(200);

    const response = await app().inject({ method: 'GET', url: '/sessions/current' });
    expect(response.statusCode).toBe(200);
    expect(response.json().id).toBe(session.id);
    expect(response.json().reps).toHaveLength(session.reps.length - 1);
    expect(response.json().reps.map((item: { id: string }) => item.id)).not.toContain(rep.id);

    await testDb.user.create({ data: { id: 'user:other' } });
    const unowned = await app('user:other').inject({ method: 'GET', url: '/sessions/current' });
    expect(unowned.statusCode).toBe(404);
    expect(unowned.json()).toEqual({ error: 'no_open_session' });
  });
});

describe('POST /sessions/:id/reps/:repId', () => {
  it('grades an answer using the injected clock and returns the result', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'strokes', strokes: rep.writing!.medians } },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      correct: true, rating: 'good', provenance: 'verified', expected: rep.atom.form,
      newlyUnlocked: expect.any(Array),
    });
    expect(await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).toMatchObject({
      answeredAt: NOW, dayKey: '2026-09-19',
    });
  });

  it('rejects a malformed answer with 400 without updating the rep', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'telepathy' } },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: 'invalid_answer' });
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('pending');
  });

  it('ignores a client-supplied correctness claim', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'text', text: 'wrong' }, correct: true },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ correct: false, rating: 'again' });
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).correct).toBe(false);
  });

  it('returns 409 for a rep already answered', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    const url = `/sessions/${session.id}/reps/${rep.id}`;
    const payload = { answer: { kind: 'strokes', strokes: rep.writing!.medians } };
    expect((await app().inject({ method: 'POST', url, payload })).statusCode).toBe(200);

    const again = await app().inject({ method: 'POST', url, payload });
    expect(again.statusCode).toBe(409);
    expect(again.json()).toEqual({ error: 'rep_answered' });
  });

  it('returns the same 404 for an unknown or unowned rep or session', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    await testDb.user.create({ data: { id: 'user:other' } });
    const payload = { answer: { kind: 'strokes', strokes: rep.writing!.medians } };

    for (const [userId, sessionId, repId] of [
      [DEFAULT_USER_ID, session.id, 'rep:missing'],
      [DEFAULT_USER_ID, 'session:missing', rep.id],
      ['user:other', session.id, rep.id],
    ]) {
      const response = await app(userId).inject({
        method: 'POST', url: `/sessions/${sessionId}/reps/${repId}`, payload,
      });
      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ error: 'rep_not_found' });
    }
  });

  it('returns 409 when the session is closed', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    expect((await app().inject({ method: 'POST', url: `/sessions/${session.id}/complete` })).statusCode).toBe(200);

    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'strokes', strokes: rep.writing!.medians } },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: 'session_completed' });
  });

  it('returns 409 when a queued target becomes locked', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const rep = recallRep(session);
    await testDb.composition.create({
      data: {
        parentId: rep.atom.id, childId: 'component:ri', slotIndex: 10,
        layout: 'left-right', requiredSkills: ['write'],
      },
    });

    const response = await app().inject({
      method: 'POST', url: `/sessions/${session.id}/reps/${rep.id}`,
      payload: { answer: { kind: 'strokes', strokes: rep.writing!.medians } },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: 'rep_locked' });
  });
});

describe('POST /sessions/:id/complete', () => {
  it('closes a session and allows its owner to repeat completion', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    const url = `/sessions/${session.id}/complete`;
    const response = await app().inject({ method: 'POST', url });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'completed' });
    const current = await app().inject({ method: 'GET', url: '/sessions/current' });
    expect(current.statusCode).toBe(404);
    expect(current.json()).toEqual({ error: 'no_open_session' });
    const repeated = await app().inject({ method: 'POST', url });
    expect(repeated.statusCode).toBe(200);
    expect(repeated.json()).toEqual({ status: 'completed' });
  });

  it('returns the same 404 for unknown and unowned sessions', async () => {
    await loadFixture(testDb);
    const session = await openSession();
    await testDb.user.create({ data: { id: 'user:other' } });

    for (const [userId, id] of [
      [DEFAULT_USER_ID, 'session:missing'],
      ['user:other', session.id],
    ]) {
      const response = await app(userId).inject({ method: 'POST', url: `/sessions/${id}/complete` });
      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ error: 'session_not_found' });
    }
    expect((await app().inject({ method: 'GET', url: '/sessions/current' })).json().id).toBe(session.id);
  });
});

describe('GET /stats', () => {
  it('reports the injected day, goal, and backlog shape', async () => {
    await loadFixture(testDb);
    const response = await app().inject({ method: 'GET', url: '/stats' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      dayKey: '2026-09-19', repsToday: 0, goalReps: 40, goalMet: false,
      streakDays: 0, overdueCount: 0, newBudget: 8,
    });
  });

  it('excludes locked overdue targets from the reported budget and next queue', async () => {
    await loadFixture(testDb);
    const locked = Array.from({ length: 60 }, (_, index) => `component:blocked-${index}`);
    await testDb.atom.createMany({
      data: locked.map((id) => ({ id, kind: 'component', track: 'hanzi', form: id, label: id })),
    });
    await testDb.composition.createMany({
      data: locked.map((parentId) => ({
        parentId, childId: 'component:ri', slotIndex: 0,
        layout: 'left-right', requiredSkills: ['write'],
      })),
    });
    await testDb.reviewState.createMany({
      data: locked.map((atomId) => ({
        userId: DEFAULT_USER_ID, atomId, skill: 'recognize', dueAt: NOW,
      })),
    });

    const stats = await app().inject({ method: 'GET', url: '/stats' });
    expect(stats.statusCode).toBe(200);
    expect(stats.json()).toMatchObject({ overdueCount: 0, newBudget: 8 });

    const session = await app().inject({ method: 'POST', url: '/sessions' });
    expect(session.statusCode).toBe(201);
    const reps = (session.json() as SessionView).reps;
    expect(reps).toHaveLength(6);
    expect(reps.every((rep) => rep.isNew && !locked.includes(rep.atom.id))).toBe(true);
  });

  it('excludes due assembly targets whose required child became locked', async () => {
    await loadFixture(testDb);
    const parents = Array.from({ length: 60 }, (_, index) => `character:blocked-assembly-${index}`);
    await testDb.atom.createMany({
      data: parents.map((id) => ({ id, kind: 'character', track: 'hanzi', form: id, label: id })),
    });
    await testDb.composition.createMany({
      data: parents.map((parentId) => ({
        parentId, childId: 'component:ri', slotIndex: 0,
        layout: 'left-right', requiredSkills: ['recognize'],
      })),
    });
    await testDb.reviewState.createMany({
      data: [
        { userId: DEFAULT_USER_ID, atomId: 'component:ri', skill: 'recognize',
          verifiedSuccesses: 2, intervalDays: 1 },
        ...parents.map((atomId) => ({
          userId: DEFAULT_USER_ID, atomId, skill: 'assemble', dueAt: NOW,
        })),
      ],
    });

    const parent = await app().inject({ method: 'GET', url: `/atoms/${parents[0]}` });
    const child = await app().inject({ method: 'GET', url: '/atoms/component:ri' });
    expect(parent.json().unlocked).toBe(true);
    expect(child.json().unlocked).toBe(false);

    const stats = await app().inject({ method: 'GET', url: '/stats' });
    expect(stats.statusCode).toBe(200);
    expect(stats.json()).toMatchObject({ overdueCount: 0, newBudget: 8 });

    const session = await app().inject({ method: 'POST', url: '/sessions' });
    expect(session.statusCode).toBe(201);
    const reps = (session.json() as SessionView).reps;
    expect(reps).toHaveLength(8);
    expect(reps.every((rep) => rep.isNew && !(parents.includes(rep.atom.id) && rep.skill === 'assemble')))
      .toBe(true);
  });
});

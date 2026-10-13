import type { Answer, AtomDetail, RepResult, RepView, SessionView, Stats } from '@app/contracts';
import type { FastifyInstance } from 'fastify';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const FIRST_DAY = new Date('2026-09-19T10:00:00.000Z');
const MAX_DAYS = 30;

type InjectResponse = Awaited<ReturnType<FastifyInstance['inject']>>;

function successfulJson<T>(response: InjectResponse, statusCode: number): T {
  expect(response.statusCode, response.body).toBe(statusCode);
  return response.json() as T;
}

function atDay(day: number): Date {
  return new Date(FIRST_DAY.getTime() + day * 24 * 60 * 60 * 1000);
}

function correctAnswerFor(rep: RepView, childrenByParent: Map<string, string[]>): Answer {
  if (rep.drill === 'recognize-choice') {
    expect(rep.choices.map((choice) => choice.id)).toContain(rep.atom.id);
    return { kind: 'choice', choiceId: rep.atom.id };
  }

  if (rep.drill === 'assemble') {
    const children = childrenByParent.get(rep.atom.id);
    if (children === undefined) throw new Error(`missing composition for ${rep.atom.id}`);
    return {
      kind: 'assembly',
      slots: rep.slots.map((slot) => {
        const atomId = children[slot.slotIndex];
        if (atomId === undefined) throw new Error(`missing slot ${slot.slotIndex} for ${rep.atom.id}`);
        return { slotIndex: slot.slotIndex, atomId };
      }),
    };
  }

  expect(rep.drill).toBe('write-strokes');
  return { kind: 'strokes', strokes: rep.writing!.medians };
}

async function strokeProgress() {
  const rows = await testDb.reviewState.findMany({
    where: { userId: DEFAULT_USER_ID, atomId: { in: ['stroke:shu', 'stroke:heng'] } },
    select: { atomId: true, skill: true, verifiedSuccesses: true, intervalDays: true, dueAt: true },
    orderBy: [{ atomId: 'asc' }, { skill: 'asc' }],
  });
  return rows.map((row) => ({
    atom: `${row.atomId}/${row.skill}`,
    verifiedSuccesses: row.verifiedSuccesses,
    intervalDays: row.intervalDays,
    dueAt: row.dueAt?.toISOString() ?? null,
  }));
}

/** One fully answered HTTP session per day, with a bounded diagnostic trace. */
async function studyUntilOffered(targetAtomId: string) {
  const childrenByParent = new Map<string, string[]>();
  for (const edge of await testDb.composition.findMany({ orderBy: { slotIndex: 'asc' } })) {
    const children = childrenByParent.get(edge.parentId) ?? [];
    children[edge.slotIndex] = edge.childId;
    childrenByParent.set(edge.parentId, children);
  }

  const trace: unknown[] = [];
  const unlockEvents: string[] = [];
  for (let day = 0; day < MAX_DAYS; day += 1) {
    const now = atDay(day);
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => now });
    try {
      const session = successfulJson<SessionView>(
        await app.inject({ method: 'POST', url: '/sessions' }), 201,
      );
      expect(session.id).toEqual(expect.any(String));
      expect(session.completedAt).toBeNull();
      expect(session.reps).toEqual(expect.any(Array));
      trace.push({
        day, date: now.toISOString(),
        offerings: session.reps.map((rep) => `${rep.atom.id}/${rep.skill}`),
        strokes: await strokeProgress(),
      });

      if (session.reps.some((rep) => rep.atom.id === targetAtomId)) {
        return { day, session, unlockEvents };
      }

      for (const rep of session.reps) {
        const result = successfulJson<RepResult>(await app.inject({
          method: 'POST',
          url: `/sessions/${session.id}/reps/${rep.id}`,
          payload: { answer: correctAnswerFor(rep, childrenByParent), effort: 'easy' },
        }), 200);
        expect(result).toMatchObject({
          correct: true, rating: 'easy', provenance: 'verified',
          newlyUnlocked: expect.any(Array),
        });
        unlockEvents.push(...result.newlyUnlocked.map((atom) => atom.id));
      }

      const completion = successfulJson<{ status: string }>(
        await app.inject({ method: 'POST', url: `/sessions/${session.id}/complete` }), 200,
      );
      expect(completion).toEqual({ status: 'completed' });
    } finally {
      await app.close();
    }
  }

  throw new Error(`${targetAtomId} was not offered within ${MAX_DAYS} days. Trace: ${JSON.stringify(trace)}`);
}

describe('the compositional journey over HTTP', () => {
  it('offers only root atoms in the first session', async () => {
    await loadFixture(testDb);
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => FIRST_DAY });
    try {
      const session = successfulJson<SessionView>(
        await app.inject({ method: 'POST', url: '/sessions' }), 201,
      );
      const parents = new Set((await testDb.composition.findMany()).map((edge) => edge.parentId));
      expect(session.reps.length).toBeGreaterThan(0);
      expect(session.reps.every((rep) => !parents.has(rep.atom.id))).toBe(true);
      expect(session.reps.map((rep) => rep.atom.id)).not.toContain('component:ri');
      expect(session.reps.map((rep) => rep.atom.id)).not.toContain('character:ming');
    } finally {
      await app.close();
    }
  });

  it('offers component:ri after its strokes reach mastery', async () => {
    await loadFixture(testDb);
    const journey = await studyUntilOffered('component:ri');
    expect(journey.day).toBeLessThan(MAX_DAYS);
    expect(journey.session.reps.map((rep) => rep.atom.id)).toContain('component:ri');
    expect(journey.unlockEvents).toContain('component:ri');
    const writing = await testDb.reviewState.findMany({
      where: {
        userId: DEFAULT_USER_ID,
        atomId: { in: ['stroke:shu', 'stroke:heng'] },
        skill: 'write',
      },
    });
    expect(writing).toHaveLength(2);
    expect(writing.every((row) => row.verifiedSuccesses >= 2 && row.intervalDays >= 1)).toBe(true);
  }, 20_000);

  it('reports the component unlocked while the character remains locked', async () => {
    await loadFixture(testDb);
    const journey = await studyUntilOffered('component:ri');
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => atDay(journey.day) });
    try {
      const component = successfulJson<AtomDetail>(
        await app.inject({ method: 'GET', url: '/atoms/component:ri' }), 200,
      );
      const character = successfulJson<AtomDetail>(
        await app.inject({ method: 'GET', url: '/atoms/character:ming' }), 200,
      );
      expect(component).toMatchObject({ atom: { id: 'component:ri' }, unlocked: true });
      expect(component.parts.map((part) => part.atom.id).sort()).toEqual(['stroke:heng', 'stroke:shu']);
      expect(component.parts.every((part) => part.mastered)).toBe(true);
      expect(character).toMatchObject({ atom: { id: 'character:ming' }, unlocked: false });
    } finally {
      await app.close();
    }
  }, 20_000);

  it('records answered reps in HTTP stats', async () => {
    await loadFixture(testDb);
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => FIRST_DAY });
    try {
      const session = successfulJson<SessionView>(
        await app.inject({ method: 'POST', url: '/sessions' }), 201,
      );
      const rep = session.reps.find((candidate) => candidate.drill === 'write-strokes');
      if (rep === undefined) throw new Error('expected a recall-text rep');
      const result = successfulJson<RepResult>(await app.inject({
        method: 'POST',
        url: `/sessions/${session.id}/reps/${rep.id}`,
        payload: { answer: { kind: 'strokes', strokes: rep.writing!.medians } },
      }), 200);
      expect(result).toMatchObject({ correct: true, rating: 'good', provenance: 'verified' });
      const stats = successfulJson<Stats>(await app.inject({ method: 'GET', url: '/stats' }), 200);
      expect(stats).toMatchObject({ dayKey: '2026-09-19', repsToday: 1 });
    } finally {
      await app.close();
    }
  });
});

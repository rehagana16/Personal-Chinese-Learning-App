import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BACKLOG_THRESHOLD } from '@app/domain';
import {
  dayKeyFor,
  loadStats,
  remainingDailyBudget,
} from '../src/stats/stats-service.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');
const audioDirs: string[] = [];

async function audioFixture(atomIds: readonly string[]): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'hearing-stats-test-'));
  audioDirs.push(dir);
  const clip = execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i',
    'sine=frequency=440:duration=0.25', '-ar', '22050', '-ac', '1',
    '-codec:a', 'libmp3lame', '-b:a', '160k', '-f', 'mp3', 'pipe:1',
  ]);
  for (const atomId of atomIds) {
    const basename = atomId.replace(/[:]/g, '_');
    await writeFile(join(dir, `${basename}.mp3`), clip);
    await testDb.atom.update({ where: { id: atomId }, data: { audioBasename: basename } });
  }
  return dir;
}

afterEach(async () => {
  await Promise.all(audioDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function createSession(
  userId = DEFAULT_USER_ID,
  goalReps = 1,
  startedAt = NOW,
  completedAt: Date | null = null,
) {
  return testDb.session.create({ data: { userId, goalReps, startedAt, completedAt } });
}

async function answeredRep(sessionId: string, position: number, dayKey: string) {
  await testDb.rep.create({
    data: {
      sessionId,
      position,
      atomId: 'stroke:heng',
      skill: 'write',
      drill: 'recall-text',
      status: 'answered',
      correct: true,
      provenance: 'verified',
      rating: 'good',
      answeredAt: NOW,
      dayKey,
    },
  });
}

async function offerNewPairs(
  sessionId: string,
  pairs: readonly { atomId: string; skill: string }[],
) {
  await testDb.rep.createMany({
    data: pairs.map((pair, position) => ({
      sessionId,
      position,
      atomId: pair.atomId,
      skill: pair.skill,
      drill: 'recall-text',
      isNew: true,
    })),
  });
}

describe('dayKeyFor', () => {
  it('formats a UTC instant as YYYY-MM-DD', () => {
    expect(dayKeyFor(NOW, 'UTC')).toBe('2026-09-19');
  });

  it('is stable across the same day', () => {
    expect(dayKeyFor(new Date('2026-09-19T23:59:59.000Z'), 'UTC')).toBe('2026-09-19');
  });

  it('respects an explicit time zone', () => {
    expect(dayKeyFor(new Date('2026-09-19T20:00:00.000Z'), 'Asia/Jakarta')).toBe('2026-09-20');
  });
});

describe('remainingDailyBudget', () => {
  it('deduplicates new pairs already offered in pending reps from closed sessions', async () => {
    await loadFixture(testDb);
    const session = await createSession(DEFAULT_USER_ID, 1, NOW, NOW);
    await offerNewPairs(session.id, [
      { atomId: 'stroke:heng', skill: 'write' },
      { atomId: 'stroke:heng', skill: 'write' },
      { atomId: 'stroke:shu', skill: 'recognize' },
      { atomId: 'stroke:pie', skill: 'assemble' },
    ]);

    expect(await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, 0)).toBe(5);
  });

  it('clamps the budget at zero after all daily introductions are offered', async () => {
    await loadFixture(testDb);
    const session = await createSession();
    await offerNewPairs(session.id, [
      { atomId: 'stroke:heng', skill: 'write' },
      { atomId: 'stroke:heng', skill: 'recognize' },
      { atomId: 'stroke:heng', skill: 'assemble' },
      { atomId: 'stroke:shu', skill: 'write' },
      { atomId: 'stroke:shu', skill: 'recognize' },
      { atomId: 'stroke:shu', skill: 'assemble' },
      { atomId: 'stroke:pie', skill: 'write' },
      { atomId: 'stroke:pie', skill: 'recognize' },
    ]);

    expect(await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, 0)).toBe(0);
  });

  it('does not count offers from a previous study day', async () => {
    await loadFixture(testDb);
    const yesterday = await createSession(
      DEFAULT_USER_ID,
      1,
      new Date('2026-09-18T10:00:00.000Z'),
    );
    await offerNewPairs(yesterday.id, [{ atomId: 'stroke:heng', skill: 'write' }]);

    expect(await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, 0)).toBe(8);
  });

  it('does not count another user\'s offers', async () => {
    await loadFixture(testDb);
    await testDb.user.create({ data: { id: 'user:other' } });
    const otherSession = await createSession('user:other');
    await offerNewPairs(otherSession.id, [{ atomId: 'stroke:heng', skill: 'write' }]);

    expect(await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, 0)).toBe(8);
  });

  it('stays at zero when the backlog has already stopped introductions', async () => {
    await loadFixture(testDb);

    expect(
      await remainingDailyBudget(testDb, DEFAULT_USER_ID, NOW, BACKLOG_THRESHOLD),
    ).toBe(0);
  });
});

describe('loadStats', () => {
  it('reports an empty day for a fresh profile', async () => {
    await loadFixture(testDb);

    expect(await loadStats(testDb, DEFAULT_USER_ID, NOW)).toMatchObject({
      dayKey: '2026-09-19',
      repsToday: 0,
      goalReps: 40,
      goalMet: false,
      streakDays: 0,
      overdueCount: 0,
      newBudget: 8,
    });
  });

  it('counts only answered reps from today', async () => {
    await loadFixture(testDb);
    const session = await createSession(DEFAULT_USER_ID, 2);

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-18');
    await testDb.rep.create({
      data: {
        sessionId: session.id,
        position: 2,
        atomId: 'stroke:shu',
        skill: 'write',
        drill: 'recall-text',
      },
    });

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).repsToday).toBe(1);
  });

  it('marks the goal met once enough reps land', async () => {
    await loadFixture(testDb);
    const session = await createSession(DEFAULT_USER_ID, 2);

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-19');

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).goalMet).toBe(true);
  });

  it('counts a streak of consecutive days that met the goal', async () => {
    await loadFixture(testDb);
    const session = await createSession();

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-18');
    await answeredRep(session.id, 2, '2026-09-17');

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).streakDays).toBe(3);
  });

  it('preserves yesterday\'s streak while today is below the goal', async () => {
    await loadFixture(testDb);
    const session = await createSession(DEFAULT_USER_ID, 2);

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-18');
    await answeredRep(session.id, 2, '2026-09-18');
    await answeredRep(session.id, 3, '2026-09-17');
    await answeredRep(session.id, 4, '2026-09-17');

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).streakDays).toBe(2);
  });

  it('breaks the streak on a missed completed day', async () => {
    await loadFixture(testDb);
    const session = await createSession();

    await answeredRep(session.id, 0, '2026-09-19');
    await answeredRep(session.id, 1, '2026-09-17');

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).streakDays).toBe(1);
  });

  it('counts only schedulable overdue review rows', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.createMany({
      data: [
        {
          userId: DEFAULT_USER_ID,
          atomId: 'stroke:heng',
          skill: 'write',
          dueAt: new Date(NOW.getTime() - 60_000),
        },
        {
          userId: DEFAULT_USER_ID,
          atomId: 'stroke:shu',
          skill: 'hear',
          dueAt: new Date(NOW.getTime() - 60_000),
        },
        {
          userId: DEFAULT_USER_ID,
          atomId: 'stroke:pie',
          skill: 'recognize',
          dueAt: new Date(NOW.getTime() + 60_000),
        },
      ],
    });

    const stats = await loadStats(testDb, DEFAULT_USER_ID, NOW);

    expect(stats.overdueCount).toBe(1);
    expect(stats.newBudget).toBe(8);
  });

  it('counts due syllable hearing only with numbered pinyin and usable audio', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.createMany({ data: ['initial:x', 'final:iang', 'tone:3'].map((atomId) => ({
      userId: DEFAULT_USER_ID, atomId, skill: 'hear', verifiedSuccesses: 2, intervalDays: 1,
    })) });
    await testDb.atom.createMany({ data: [
      { id: 'syllable:invalid', kind: 'syllable', track: 'pinyin', form: 'invalid', label: 'invalid' },
      { id: 'syllable:missing', kind: 'syllable', track: 'pinyin', form: 'missing', label: 'missing', pinyin: 'missing1' },
    ] });
    await testDb.reviewState.createMany({ data: ['syllable:xiang3', 'syllable:invalid', 'syllable:missing'].map((atomId) => ({
      userId: DEFAULT_USER_ID, atomId, skill: 'hear', dueAt: NOW,
    })) });
    const dir = await audioFixture(['syllable:xiang3', 'syllable:invalid']);

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW, dir)).overdueCount).toBe(1);
    await rm(join(dir, 'syllable_xiang3.mp3'));
    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW, dir)).overdueCount).toBe(0);
  });

  it('stops new introductions when a due syllable reaches the backlog threshold', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.createMany({ data: ['initial:x', 'final:iang', 'tone:3'].map((atomId) => ({
      userId: DEFAULT_USER_ID, atomId, skill: 'hear', verifiedSuccesses: 2, intervalDays: 1,
    })) });
    const strokes = Array.from({ length: BACKLOG_THRESHOLD - 1 }, (_, index) => ({
      id: `stroke:backlog-${index}`, kind: 'stroke', track: 'hanzi',
      form: `backlog-${index}`, label: `backlog-${index}`,
    }));
    await testDb.atom.createMany({ data: strokes });
    await testDb.reviewState.createMany({ data: [
      ...strokes.map((atom) => ({ userId: DEFAULT_USER_ID, atomId: atom.id, skill: 'write', dueAt: NOW })),
      { userId: DEFAULT_USER_ID, atomId: 'syllable:xiang3', skill: 'hear', dueAt: NOW },
    ] });
    const dir = await audioFixture(['syllable:xiang3']);

    expect(await loadStats(testDb, DEFAULT_USER_ID, NOW, dir)).toMatchObject({
      overdueCount: BACKLOG_THRESHOLD,
      newBudget: 0,
    });
  });

  it('reports the daily budget remaining after new pairs were offered', async () => {
    await loadFixture(testDb);
    const session = await createSession();
    await offerNewPairs(session.id, [
      { atomId: 'stroke:heng', skill: 'write' },
      { atomId: 'stroke:shu', skill: 'write' },
    ]);

    expect((await loadStats(testDb, DEFAULT_USER_ID, NOW)).newBudget).toBe(6);
  });
});

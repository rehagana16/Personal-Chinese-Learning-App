import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitRep } from '../src/session/rep-service.js';
import { completeSession, startSession } from '../src/session/session-service.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');
const audioDirs: string[] = [];

async function hearingClip(atomId: string): Promise<{ dir: string; path: string }> {
  const dir = await mkdtemp(join(tmpdir(), 'hearing-rep-test-'));
  audioDirs.push(dir);
  const basename = atomId.replace(/[:]/g, '_');
  const path = join(dir, `${basename}.mp3`);
  await writeFile(path, execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i',
    'sine=frequency=440:duration=0.25', '-ar', '22050', '-ac', '1',
    '-codec:a', 'libmp3lame', '-b:a', '160k', '-f', 'mp3', 'pipe:1',
  ]));
  await testDb.atom.update({ where: { id: atomId }, data: { audioBasename: basename } });
  return { dir, path };
}

afterEach(async () => {
  await Promise.all(audioDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function repOfDrill(drill: string) {
  const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
  const rep = session.reps.find((candidate) => candidate.drill === drill);
  if (rep === undefined) throw new Error(`no ${drill} rep in the queue`);
  return { session, rep };
}

describe('submitRep', () => {
  it('resolves authoritative geometry again instead of trusting the previously issued prompt', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    await testDb.atom.update({ where: { id: rep.atom.id }, data: {
      strokePaths: ['M 100 100 L 900 900'], strokeMedians: [[[100, 100], [900, 900]]],
    } });
    const result = await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'strokes', strokes: rep.writing!.medians } }, NOW);
    expect(result.correct).toBe(false);
    expect((await testDb.reviewState.findFirstOrThrow()).verifiedSuccesses).toBe(0);
  });

  it('grades syllable hearing against numbered pinyin with verified provenance', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.createMany({ data: ['initial:x', 'final:iang', 'tone:3'].map((atomId) => ({
      userId: DEFAULT_USER_ID, atomId, skill: 'hear', verifiedSuccesses: 2, intervalDays: 1,
    })) });
    const { dir } = await hearingClip('syllable:xiang3');
    const session = await startSession(testDb, DEFAULT_USER_ID, NOW, dir);
    const rep = session.reps.find((item) => item.atom.id === 'syllable:xiang3' && item.skill === 'hear');
    if (rep === undefined) throw new Error('missing syllable hearing rep');

    const result = await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'text', text: 'xiang3' } }, NOW, dir);
    expect(result).toMatchObject({ correct: true, provenance: 'verified', expected: 'xiang3' });
  });

  it('persists skipped when hearing audio disappears and grants no mastery credit', async () => {
    await loadFixture(testDb);
    const { dir, path } = await hearingClip('initial:x');
    const session = await startSession(testDb, DEFAULT_USER_ID, NOW, dir);
    const rep = session.reps.find((item) => item.atom.id === 'initial:x' && item.skill === 'hear');
    if (rep === undefined) throw new Error('missing root hearing rep');
    await rm(path);

    await expect(submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'choice', choiceId: 'initial:x' } }, NOW, dir))
      .rejects.toThrow('rep audio unavailable');
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('skipped');
    expect(await testDb.reviewState.count({ where: {
      userId: DEFAULT_USER_ID, atomId: 'initial:x', skill: 'hear',
    } })).toBe(0);
  });
  it('grades a correct canonical stroke answer and schedules the atom forward', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');

    const result = await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'strokes', strokes: rep.writing!.medians } }, NOW);

    expect(result).toMatchObject({ correct: true, rating: 'good', provenance: 'verified' });
    expect(result.expected).toBe(rep.atom.form);
    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill },
    });
    expect(state.reps).toBe(1);
    expect(state.verifiedSuccesses).toBe(1);
    expect(state.dueAt?.getTime()).toBeGreaterThan(NOW.getTime());
    expect(await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).toMatchObject({
      status: 'answered', correct: true, rating: 'good', provenance: 'verified',
      dayKey: '2026-09-19', answeredAt: NOW,
    });
  });

  it('grades a wrong answer as again and counts no verified success', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    const result = await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'text', text: 'definitely-wrong' }, effort: 'easy' }, NOW);

    expect(result).toMatchObject({ correct: false, rating: 'again', provenance: 'verified' });
    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill },
    });
    expect(state.verifiedSuccesses).toBe(0);
    expect(state.reps).toBe(1);
  });

  it('honours an effort hint only on a correct answer', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    const result = await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'strokes', strokes: rep.writing!.medians }, effort: 'easy' }, NOW);
    expect(result.rating).toBe('easy');
  });

  it('refuses an already answered rep without crediting it twice', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    const payload = { answer: { kind: 'strokes' as const, strokes: rep.writing!.medians } };
    await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, payload, NOW);
    await expect(submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, payload, NOW))
      .rejects.toThrow(/already answered/i);
    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill },
    });
    expect(state).toMatchObject({ reps: 1, verifiedSuccesses: 1 });
  });

  it('gives the same not-found error for unknown and unowned reps or sessions', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    await testDb.user.create({ data: { id: 'user:other' } });
    const payload = { answer: { kind: 'strokes' as const, strokes: rep.writing!.medians } };

    for (const [userId, sessionId, repId] of [
      [DEFAULT_USER_ID, 'session:missing', rep.id],
      [DEFAULT_USER_ID, session.id, 'rep:missing'],
      ['user:other', session.id, rep.id],
      ['user:missing', session.id, rep.id],
    ]) {
      await expect(submitRep(testDb, userId!, sessionId!, repId!, payload, NOW))
        .rejects.toThrow('rep not found');
    }
    expect(await testDb.reviewState.count()).toBe(0);
  });

  it('refuses a pending rep after its session is completed', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    await completeSession(testDb, DEFAULT_USER_ID, session.id, NOW);

    await expect(submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'strokes', strokes: rep.writing!.medians } }, NOW))
      .rejects.toThrow(/session completed/i);
    expect(await testDb.reviewState.count()).toBe(0);
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('pending');
  });

  it('refuses a queued target that became locked before submission', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    await testDb.composition.create({
      data: {
        parentId: rep.atom.id, childId: 'component:ri', slotIndex: 10,
        layout: 'left-right', requiredSkills: ['write'],
      },
    });

    await expect(submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'strokes', strokes: rep.writing!.medians } }, NOW))
      .rejects.toThrow(/locked/i);
    expect(await testDb.reviewState.count()).toBe(0);
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('pending');
  });

  it('refuses an assembly rep when its target is unlocked but a required child is locked', async () => {
    await loadFixture(testDb);
    await testDb.atom.create({
      data: { id: 'character:assembly-probe', kind: 'character', track: 'hanzi',
        form: 'probe', label: 'assembly probe' },
    });
    await testDb.composition.create({
      data: { parentId: 'character:assembly-probe', childId: 'component:ri',
        slotIndex: 0, layout: 'left-right', requiredSkills: ['recognize'] },
    });
    await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'component:ri', skill: 'recognize',
        verifiedSuccesses: 2, intervalDays: 1 },
    });
    const session = await testDb.session.create({
      data: { userId: DEFAULT_USER_ID, goalReps: 40, startedAt: NOW },
    });
    const rep = await testDb.rep.create({
      data: { sessionId: session.id, position: 0, atomId: 'character:assembly-probe',
        skill: 'assemble', drill: 'assemble' },
    });

    await expect(submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'assembly', slots: [{ slotIndex: 0, atomId: 'component:ri' }] } }, NOW))
      .rejects.toThrow(/locked/i);
    expect(await testDb.reviewState.count({
      where: { userId: DEFAULT_USER_ID, atomId: 'character:assembly-probe', skill: 'assemble' },
    })).toBe(0);
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('pending');
  });

  it('reports only an atom that this rep just unlocked', async () => {
    await loadFixture(testDb);
    for (const atomId of ['stroke:shu', 'stroke:heng']) {
      await testDb.reviewState.create({
        data: {
          userId: DEFAULT_USER_ID, atomId, skill: 'write', verifiedSuccesses: 1,
          intervalDays: 3, dueAt: new Date(NOW.getTime() - 60_000),
        },
      });
    }
    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const shu = session.reps.find((r) => r.atom.id === 'stroke:shu' && r.skill === 'write');
    const heng = session.reps.find((r) => r.atom.id === 'stroke:heng' && r.skill === 'write');
    if (shu === undefined || heng === undefined) throw new Error('expected both strokes due');

    const first = await submitRep(testDb, DEFAULT_USER_ID, session.id, shu.id,
      { answer: { kind: 'strokes', strokes: shu.writing!.medians }, effort: 'easy' }, NOW);
    const second = await submitRep(testDb, DEFAULT_USER_ID, session.id, heng.id,
      { answer: { kind: 'strokes', strokes: heng.writing!.medians }, effort: 'easy' }, NOW);
    expect(first.newlyUnlocked).toEqual([]);
    expect(second.newlyUnlocked.map((atom) => atom.id)).toEqual(['component:ri']);
  });

  it('records a synthetic speech rep without granting verified mastery', async () => {
    await loadFixture(testDb);
    for (const atomId of ['initial:x', 'final:iang']) {
      await testDb.reviewState.create({
        data: { userId: DEFAULT_USER_ID, atomId, skill: 'hear', verifiedSuccesses: 2, intervalDays: 1 },
      });
    }
    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const rep = await testDb.rep.create({
      data: { sessionId: session.id, position: 999, atomId: 'syllable:xiang3', skill: 'say', drill: 'say-speech' },
    });

    const result = await submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
      { answer: { kind: 'speech', transcript: 'xiǎng' } }, NOW);
    expect(result).toMatchObject({ correct: true, provenance: 'self_reported' });
    expect(result.newlyUnlocked).toEqual([]);
    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: 'syllable:xiang3', skill: 'say' },
    });
    expect(state.verifiedSuccesses).toBe(0);
  });

  it('rolls back the scheduler write when a later step fails', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    const before = await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } });
    const stateBefore = await testDb.reviewState.create({
      data: {
        userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill,
        verifiedSuccesses: 1, dueAt: NOW,
      },
    });
    vi.stubEnv('APP_TIMEZONE', 'Invalid/Zone');
    try {
      await expect(submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
        { answer: { kind: 'strokes', strokes: rep.writing!.medians } }, NOW))
        .rejects.toThrow(RangeError);
    } finally {
      vi.unstubAllEnvs();
    }
    expect(await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).toEqual(before);
    expect(await testDb.reviewState.findUnique({
      where: { userId_atomId_skill: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill } },
    })).toEqual(stateBefore);
  });

  it('serializes simultaneous duplicate submissions', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    const payload = { answer: { kind: 'strokes' as const, strokes: rep.writing!.medians } };
    const results = await Promise.allSettled([
      submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, payload, NOW),
      submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, payload, NOW),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill },
    });
    expect(state).toMatchObject({ reps: 1, verifiedSuccesses: 1 });
  });

  it('serializes different reps for the same atom and skill without losing a review', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    const duplicate = await testDb.rep.create({
      data: {
        sessionId: session.id, position: 999, atomId: rep.atom.id, skill: rep.skill,
        drill: rep.drill,
      },
    });
    const payload = { answer: { kind: 'strokes' as const, strokes: rep.writing!.medians } };
    await Promise.all([
      submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id, payload, NOW),
      submitRep(testDb, DEFAULT_USER_ID, session.id, duplicate.id, payload, NOW),
    ]);
    const state = await testDb.reviewState.findFirstOrThrow({
      where: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill },
    });
    expect(state).toMatchObject({ reps: 2, verifiedSuccesses: 2 });
  });

  it('serializes completion against submission', async () => {
    await loadFixture(testDb);
    const { session, rep } = await repOfDrill('write-strokes');
    const results = await Promise.allSettled([
      submitRep(testDb, DEFAULT_USER_ID, session.id, rep.id,
        { answer: { kind: 'strokes', strokes: rep.writing!.medians } }, NOW),
      completeSession(testDb, DEFAULT_USER_ID, session.id, NOW),
    ]);
    expect(results[1]?.status).toBe('fulfilled');
    if (results[0]?.status === 'rejected') {
      expect(results[0].reason.message).toMatch(/session completed/i);
    }
    const answered = (await testDb.rep.findUniqueOrThrow({ where: { id: rep.id } })).status === 'answered';
    const state = await testDb.reviewState.findUnique({
      where: { userId_atomId_skill: { userId: DEFAULT_USER_ID, atomId: rep.atom.id, skill: rep.skill } },
    });
    expect(state?.reps ?? 0).toBe(answered ? 1 : 0);
  });
});

import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_DAILY_GOAL } from '@app/domain';
import { completeSession, currentSession, startSession } from '../src/session/session-service.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');
const TOMORROW = new Date('2026-09-20T10:00:00.000Z');
const audioDirs: string[] = [];

async function audioFixture(atomIds: readonly string[]): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'hearing-session-test-'));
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

describe('startSession', () => {
  it('filters writing before selection and preserves incompatible resumed reps', async () => {
    await loadFixture(testDb);
    const first = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const write = first.reps.find(rep => rep.skill === 'write')!;
    const resumed = await startSession(testDb, DEFAULT_USER_ID, NOW, undefined, { writing: false });
    expect(resumed.reps.map(rep => rep.id)).toContain(write.id);
    await completeSession(testDb, DEFAULT_USER_ID, first.id, NOW);
    const reduced = await startSession(testDb, DEFAULT_USER_ID, TOMORROW, undefined, { writing: false });
    expect(reduced.reps.some(rep => rep.skill === 'write')).toBe(false);
    expect(reduced.reps).toHaveLength(3);
  });

  it('upgrades only pending writes and derives counts from all persisted rows', async () => {
    await loadFixture(testDb);
    const session = await testDb.session.create({ data: { userId: DEFAULT_USER_ID, goalReps: 40,
      reps: { create: ['answered', 'skipped', 'pending'].map((status, position) => ({
        atomId: 'stroke:heng', skill: 'write', drill: 'recall-text', position, status,
      })) } }, include: { reps: true } });
    const before = session.reps.find(rep => rep.status === 'answered')!;
    const resumed = await currentSession(testDb, DEFAULT_USER_ID);
    expect(resumed?.counts).toEqual({ total: 3, answered: 1, skipped: 1, pending: 1, unavailable: 0 });
    expect(resumed?.reps[0]?.drill).toBe('write-strokes');
    expect(resumed?.reps[0]?.writing?.medians.length).toBeGreaterThan(0);
    expect(await testDb.rep.findUnique({ where: { id: before.id } })).toEqual(before);
  });

  it('persists an ordered, schedulable queue of unlocked root atoms', async () => {
    await loadFixture(testDb);

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const row = await testDb.session.findUniqueOrThrow({ where: { id: session.id } });

    expect(row.startedAt).toEqual(NOW);
    expect(session.goalReps).toBe(DEFAULT_DAILY_GOAL);
    expect(session.reps.length).toBeGreaterThan(0);
    expect(session.reps.length).toBeLessThanOrEqual(8);
    expect(session.reps.every((rep) => rep.isNew)).toBe(true);
    expect(session.reps.map((rep) => rep.position)).toEqual(session.reps.map((_, index) => index));
    expect(session.reps.map((rep) => rep.atom.id)).not.toContain('component:ri');
    expect(session.reps.map((rep) => rep.atom.id)).not.toContain('character:ming');
    expect(session.reps.map((rep) => rep.skill)).not.toContain('hear');
    expect(session.reps.map((rep) => rep.skill)).not.toContain('say');
  });

  it('enables root hearing only when usable audio exists', async () => {
    await loadFixture(testDb);
    const noAudio = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(noAudio.reps.some((rep) => rep.skill === 'hear')).toBe(false);
    await completeSession(testDb, DEFAULT_USER_ID, noAudio.id, NOW);

    const dir = await audioFixture(['initial:x', 'final:iang', 'tone:2', 'tone:3']);
    const withAudio = await startSession(testDb, DEFAULT_USER_ID, TOMORROW, dir);
    expect(withAudio.reps.filter((rep) => rep.skill === 'hear').map((rep) => rep.atom.id).sort())
      .toEqual(['final:iang', 'initial:x']);
    expect(withAudio.reps.filter((rep) => rep.skill === 'hear')
      .every((rep) => rep.drill === 'recognize-choice' && rep.audioUrl !== null)).toBe(true);
  });

  it('unlocks typed syllable hearing after all three hearing prerequisites are mastered', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.createMany({ data: ['initial:x', 'final:iang', 'tone:3'].map((atomId) => ({
      userId: DEFAULT_USER_ID, atomId, skill: 'hear', verifiedSuccesses: 2, intervalDays: 1,
    })) });
    const dir = await audioFixture(['syllable:xiang3']);

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW, dir);
    expect(session.reps).toContainEqual(expect.objectContaining({
      skill: 'hear', drill: 'recall-text', atom: expect.objectContaining({ id: 'syllable:xiang3' }),
    }));
  });

  it('builds choices only from the currently unlocked pool, even when it is small', async () => {
    await loadFixture(testDb);

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const recognize = session.reps.find((rep) => rep.drill === 'recognize-choice');
    const eligible = ['stroke:heng', 'stroke:pie', 'stroke:shu', 'initial:x', 'final:iang', 'tone:2', 'tone:3'];

    expect(recognize).toBeDefined();
    expect(recognize?.choices.map((choice) => choice.id)).toContain(recognize?.atom.id);
    expect(new Set(recognize?.choices.map((choice) => choice.id)).size).toBe(recognize?.choices.length);
    expect(recognize?.choices.every((choice) => eligible.includes(choice.id))).toBe(true);

    await completeSession(testDb, DEFAULT_USER_ID, session.id, NOW);
    await testDb.atom.deleteMany({ where: { id: { notIn: ['stroke:heng', 'stroke:shu'] } } });
    const small = await startSession(testDb, DEFAULT_USER_ID, TOMORROW);
    expect(small.reps.find((rep) => rep.drill === 'recognize-choice')?.choices).toHaveLength(2);
  });

  it('returns the same open session under concurrent starts', async () => {
    await loadFixture(testDb);

    const [first, second] = await Promise.all([
      startSession(testDb, DEFAULT_USER_ID, NOW),
      startSession(testDb, DEFAULT_USER_ID, NOW),
    ]);

    expect(second.id).toBe(first.id);
    expect(await testDb.session.count()).toBe(1);
  });

  it('counts unanswered offers from closed sessions against the daily quota', async () => {
    await loadFixture(testDb);
    const first = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(first.reps.filter((rep) => rep.isNew)).toHaveLength(6);

    await completeSession(testDb, DEFAULT_USER_ID, first.id, NOW);
    const sameDay = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(sameDay.reps.filter((rep) => rep.isNew)).toHaveLength(0);

    await completeSession(testDb, DEFAULT_USER_ID, sameDay.id, NOW);
    const nextDay = await startSession(testDb, DEFAULT_USER_ID, TOMORROW);
    expect(nextDay.reps.filter((rep) => rep.isNew).length).toBeGreaterThan(0);
  });

  it('does not queue locked due atoms or use them as choices', async () => {
    await loadFixture(testDb);
    await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'component:ri', skill: 'recognize', dueAt: NOW },
    });

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(session.reps.map((rep) => rep.atom.id)).not.toContain('component:ri');
    expect(session.reps.flatMap((rep) => rep.choices.map((choice) => choice.id))).not.toContain('component:ri');
  });

  it('does not expose assembly when a required child is currently locked', async () => {
    await loadFixture(testDb);
    for (const atomId of ['component:ri', 'component:yue']) {
      for (const skill of ['recognize', 'write']) {
        await testDb.reviewState.create({
          data: { userId: DEFAULT_USER_ID, atomId, skill, verifiedSuccesses: 2, intervalDays: 1 },
        });
      }
    }
    await testDb.reviewState.create({
      data: { userId: DEFAULT_USER_ID, atomId: 'character:ming', skill: 'assemble', dueAt: NOW },
    });

    const session = await startSession(testDb, DEFAULT_USER_ID, NOW);
    expect(session.reps.some((rep) => rep.atom.id === 'character:ming' && rep.drill === 'assemble')).toBe(false);
    expect(session.reps.flatMap((rep) => rep.candidates.map((candidate) => candidate.id))).not.toContain('component:ri');
  });
});

describe('currentSession', () => {
  it('marks persisted hearing reps skipped under resume when audio disappears', async () => {
    await loadFixture(testDb);
    const dir = await audioFixture(['initial:x']);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW, dir);
    const hearing = started.reps.find((rep) => rep.atom.id === 'initial:x' && rep.skill === 'hear');
    if (hearing === undefined) throw new Error('missing hearing rep');
    await rm(join(dir, 'initial_x.mp3'));

    const resumed = await currentSession(testDb, DEFAULT_USER_ID, dir);
    expect(resumed?.reps.map((rep) => rep.id)).not.toContain(hearing.id);
    expect((await testDb.rep.findUniqueOrThrow({ where: { id: hearing.id } })).status).toBe('skipped');
  });

  it('returns null when nothing is open', async () => {
    await loadFixture(testDb);
    expect(await currentSession(testDb, DEFAULT_USER_ID)).toBeNull();
  });

  it('resumes only pending reps in persisted position order', async () => {
    await loadFixture(testDb);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW);
    await testDb.rep.update({ where: { id: started.reps[0]!.id }, data: { status: 'answered' } });

    const resumed = await currentSession(testDb, DEFAULT_USER_ID);
    expect(resumed?.id).toBe(started.id);
    expect(resumed?.reps.map((rep) => rep.position)).toEqual(started.reps.slice(1).map((rep) => rep.position));
  });

  it('hides a queued drill if its target becomes locked', async () => {
    await loadFixture(testDb);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW);
    const target = started.reps[0]!;
    await testDb.composition.create({
      data: {
        parentId: target.atom.id,
        childId: 'component:ri',
        slotIndex: 10,
        layout: 'left-right',
        requiredSkills: ['write'],
      },
    });

    const resumed = await currentSession(testDb, DEFAULT_USER_ID);
    expect(resumed?.reps.map((rep) => rep.id)).not.toContain(target.id);
    expect(resumed?.counts.unavailable).toBe(2);
    expect(resumed!.counts.pending).toBe(resumed!.reps.length + resumed!.counts.unavailable);
    expect(resumed!.counts.total).toBe(resumed!.counts.answered + resumed!.counts.skipped + resumed!.counts.pending);
  });
});

describe('completeSession', () => {
  it('returns the same not-found error for an unknown or unowned session', async () => {
    await loadFixture(testDb);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW);
    await testDb.user.create({ data: { id: 'user:other' } });

    await expect(completeSession(testDb, DEFAULT_USER_ID, 'session:missing', NOW)).rejects.toThrow('session not found');
    await expect(completeSession(testDb, 'user:other', started.id, NOW)).rejects.toThrow('session not found');
    await expect(completeSession(testDb, 'user:missing', started.id, NOW)).rejects.toThrow('session not found');
    expect(await currentSession(testDb, DEFAULT_USER_ID)).not.toBeNull();
  });

  it('closes the owner\'s session and treats a repeat as success', async () => {
    await loadFixture(testDb);
    const started = await startSession(testDb, DEFAULT_USER_ID, NOW);

    await completeSession(testDb, DEFAULT_USER_ID, started.id, NOW);
    await completeSession(testDb, DEFAULT_USER_ID, started.id, TOMORROW);
    expect(await currentSession(testDb, DEFAULT_USER_ID)).toBeNull();
    expect((await testDb.session.findUniqueOrThrow({ where: { id: started.id } })).completedAt).toEqual(NOW);
  });
});

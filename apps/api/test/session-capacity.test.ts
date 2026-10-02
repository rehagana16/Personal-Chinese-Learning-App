import { afterEach, describe, expect, it, vi } from 'vitest';
import { startSession } from '../src/session/session-service.js';
import { testDb } from './db-helper.js';

const NOW = new Date('2026-09-19T10:00:00.000Z');
const USER_ID = 'capacity-user';
const checked: string[] = [];

vi.mock('../src/media/routes.js', () => ({
  hasUsableAudio: vi.fn(async (basename: string | null) => {
    if (basename !== null) checked.push(basename);
    return basename !== null && !basename.startsWith('missing_');
  }),
}));

afterEach(() => { checked.length = 0; });

async function seedRoots(count: number, dueCount = 0): Promise<void> {
  await testDb.user.create({ data: { id: USER_ID } });
  await testDb.atom.createMany({
    data: Array.from({ length: count }, (_, index) => {
      const suffix = String(index).padStart(4, '0');
      return {
        id: `initial:capacity${suffix}`,
        kind: 'initial', track: 'pinyin', form: `capacity${suffix}`,
        label: `capacity${suffix}`,
        audioBasename: `${index < 2 ? 'missing' : 'valid'}_${suffix}`,
      };
    }),
  });
  await testDb.reviewState.createMany({
    data: Array.from({ length: dueCount }, (_, index) => ({
      userId: USER_ID,
      atomId: `initial:capacity${String(index).padStart(4, '0')}`,
      skill: 'hear',
      dueAt: new Date(NOW.getTime() - (dueCount - index) * 1_000),
    })),
  });
}

describe('session hearing capacity', () => {
  it('filters writes before the overdue cap without removing playable hearing', async () => {
    await seedRoots(100, 100);
    await testDb.atom.createMany({ data: Array.from({ length: 65 }, (_, index) => ({
      id: `stroke:capacity${index}`, kind: 'stroke', track: 'hanzi', form: '-', label: 'test stroke',
    })) });
    await testDb.reviewState.createMany({ data: Array.from({ length: 65 }, (_, index) => ({
      userId: USER_ID, atomId: `stroke:capacity${index}`, skill: 'write',
      dueAt: new Date(NOW.getTime() - 1_000_000),
    })) });
    const session = await startSession(testDb, USER_ID, NOW, 'mock-audio', { writing: false });
    expect(session.reps).toHaveLength(60);
    expect(session.reps.every(rep => rep.skill === 'hear')).toBe(true);
    expect(await testDb.rep.count({ where: { skill: 'write' } })).toBe(0);
  });

  it('fills eight frontier slots past missing audio without inspecting the rest', async () => {
    await seedRoots(300);

    const session = await startSession(testDb, USER_ID, NOW, 'mock-audio');

    expect(session.reps).toHaveLength(8);
    expect(session.reps.map((rep) => rep.atom.id)).toEqual(
      Array.from({ length: 8 }, (_, index) => `initial:capacity${String(index + 2).padStart(4, '0')}`),
    );
    expect(new Set(checked).size).toBe(10);
  });

  it('fills the oldest sixty playable due reps and throttles all frontier checks', async () => {
    await seedRoots(300, 200);

    const session = await startSession(testDb, USER_ID, NOW, 'mock-audio');

    expect(session.reps).toHaveLength(60);
    expect(session.reps.every((rep) => !rep.isNew)).toBe(true);
    expect(session.reps.map((rep) => rep.atom.id)).toEqual(
      Array.from({ length: 60 }, (_, index) => `initial:capacity${String(index + 2).padStart(4, '0')}`),
    );
    expect(new Set(checked).size).toBe(62);
    expect(checked).not.toContain('valid_0200');
  });

  it('uses only the remaining daily new-pair budget and skips offered pairs before audio checks', async () => {
    await seedRoots(300);
    await testDb.session.create({
      data: {
        userId: USER_ID, goalReps: 40, startedAt: NOW, completedAt: NOW,
        reps: {
          create: Array.from({ length: 6 }, (_, index) => ({
            position: index,
            atomId: `initial:capacity${String(index).padStart(4, '0')}`,
            skill: 'hear', drill: 'recognize-choice', isNew: true,
          })),
        },
      },
    });

    const session = await startSession(testDb, USER_ID, NOW, 'mock-audio');

    expect(session.reps.map((rep) => rep.atom.id)).toEqual([
      'initial:capacity0006', 'initial:capacity0007',
    ]);
    expect(new Set(checked)).toEqual(new Set(['valid_0006', 'valid_0007']));
  });
});

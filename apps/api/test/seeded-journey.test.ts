import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Answer, AtomDetail, RepResult, SessionView } from '@app/contracts';
import { afterEach, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

const START = new Date('2026-09-19T10:00:00Z');
const ROOTS = ['initial:x', 'final:iang', 'tone:3'];
const dirs: string[] = [];

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

it('studies from root hearing to an audible, fully unlocked syllable over HTTP', async () => {
  await loadFixture(testDb);
  await testDb.composition.create({ data: {
    parentId: 'syllable:xiang3', childId: 'tone:3', slotIndex: 2,
    layout: 'tone', requiredSkills: ['hear'],
  } });
  const dir = await mkdtemp(join(tmpdir(), 'seed-journey-'));
  dirs.push(dir);
  const clip = execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi',
    '-i', 'sine=frequency=440:duration=0.25', '-ar', '22050', '-ac', '1',
    '-codec:a', 'libmp3lame', '-b:a', '160k', '-f', 'mp3', 'pipe:1',
  ]);
  for (const atomId of [...ROOTS, 'syllable:xiang3']) {
    const basename = atomId.replace(':', '_');
    await writeFile(join(dir, `${basename}.mp3`), clip);
    await testDb.atom.update({ where: { id: atomId }, data: { audioBasename: basename } });
  }

  let syllableOffered = false;
  let verifiedHear = false;
  for (let day = 0; day < 30 && !syllableOffered; day += 1) {
    const now = new Date(START.getTime() + day * 86_400_000);
    const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => now, audioDir: dir });
    try {
      const response = await app.inject({ method: 'POST', url: '/sessions' });
      expect(response.statusCode, response.body).toBe(201);
      const session = response.json<SessionView>();
      if (day === 0) {
        const parents = new Set((await testDb.composition.findMany()).map((edge) => edge.parentId));
        expect(session.reps.length).toBeGreaterThan(0);
        expect(session.reps.every((rep) => !parents.has(rep.atom.id))).toBe(true);
        expect(session.reps.some((rep) => rep.skill === 'hear')).toBe(true);
        const listeningRoots = new Set((await testDb.atom.findMany({
          where: { audioBasename: { not: null } }, select: { id: true },
        })).filter((atom) => !parents.has(atom.id)).map((atom) => atom.id));
        expect(session.reps.filter((rep) => rep.skill === 'hear')
          .every((rep) => listeningRoots.has(rep.atom.id))).toBe(true);
      }
      const detailResponse = await app.inject({ method: 'GET', url: '/atoms/syllable:xiang3' });
      expect(detailResponse.statusCode).toBe(200);
      const detail = detailResponse.json<AtomDetail>();
      const states = await testDb.reviewState.findMany({
        where: { userId: DEFAULT_USER_ID, atomId: { in: ROOTS }, skill: 'hear' },
      });
      const allMastered = ROOTS.every((root) => states.some((state) => state.atomId === root
        && state.verifiedSuccesses >= 2 && state.intervalDays >= 1));
      expect(detail.unlocked).toBe(allMastered);
      if (session.reps.some((rep) => rep.atom.id === 'syllable:xiang3')) {
        expect(allMastered).toBe(true);
        const syllable = session.reps.find((rep) => rep.atom.id === 'syllable:xiang3')!;
        expect(syllable.audioUrl).toBe('/media/syllable%3Axiang3');
        if (!syllable.audioUrl) throw new Error('Unlocked syllable has no playable audio URL');
        const media = await app.inject({ method: 'GET', url: syllable.audioUrl });
        expect(media.statusCode).toBe(200);
        expect(media.rawPayload).toEqual(clip);
        const graded = await app.inject({ method: 'POST',
          url: `/sessions/${session.id}/reps/${syllable.id}`,
          payload: { answer: { kind: 'text', text: 'xiang3' } },
        });
        expect(graded.statusCode, graded.body).toBe(200);
        expect(graded.json<RepResult>()).toMatchObject({ correct: true, provenance: 'verified' });
        syllableOffered = true;
        break;
      }
      for (const rep of session.reps) {
        let answer: Answer;
        if (rep.drill === 'recognize-choice') answer = { kind: 'choice', choiceId: rep.atom.id };
        else if (rep.drill === 'assemble') {
          const edges = await testDb.composition.findMany({ where: { parentId: rep.atom.id } });
          answer = { kind: 'assembly', slots: edges.map((edge) => ({
            slotIndex: edge.slotIndex, atomId: edge.childId,
          })) };
        } else if (rep.drill === 'write-strokes') answer = { kind: 'strokes', strokes: rep.writing!.medians };
        else answer = { kind: 'text', text: rep.atom.form };
        const graded = await app.inject({ method: 'POST',
          url: `/sessions/${session.id}/reps/${rep.id}`,
          payload: { answer, effort: 'easy' },
        });
        expect(graded.statusCode, graded.body).toBe(200);
        const result = graded.json<RepResult>();
        expect(result.correct).toBe(true);
        if (rep.skill === 'hear') {
          expect(result.provenance).toBe('verified');
          verifiedHear = true;
        }
      }
      expect((await app.inject({ method: 'POST', url: `/sessions/${session.id}/complete` })).statusCode).toBe(200);
    } finally {
      await app.close();
    }
  }
  expect(verifiedHear).toBe(true);
  expect(syllableOffered).toBe(true);
  expect(await testDb.rep.count({ where: { status: 'answered', skill: 'hear' } })).toBeGreaterThan(0);
});

it('keeps repeated component edges as separate assembly slots', async () => {
  await loadFixture(testDb);
  await testDb.composition.create({ data: {
    parentId: 'component:ri', childId: 'stroke:heng', slotIndex: 2,
    layout: 'stroke-seq', requiredSkills: ['write'],
  } });
  await testDb.reviewState.createMany({ data: ['stroke:shu', 'stroke:heng'].map((atomId) => ({
    userId: DEFAULT_USER_ID, atomId, skill: 'write', verifiedSuccesses: 2, intervalDays: 1,
  })) });
  const app = buildApp({ db: testDb, userId: DEFAULT_USER_ID, now: () => START });
  try {
    const response = await app.inject({ method: 'POST', url: '/sessions' });
    expect(response.statusCode, response.body).toBe(201);
    const session = response.json<SessionView>();
    const rep = session.reps.find((item) => item.atom.id === 'component:ri' && item.drill === 'assemble');
    expect(rep).toBeDefined();
    expect(rep?.slots.map((slot) => slot.slotIndex)).toEqual([0, 1, 2]);
    expect(rep?.candidates.filter((atom) => atom.id === 'stroke:heng')).toHaveLength(2);
  } finally {
    await app.close();
  }
});

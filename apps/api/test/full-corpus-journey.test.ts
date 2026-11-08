import { execFileSync } from 'node:child_process';
import * as childProcess from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { atomSchema, type Answer, type SessionView } from '@app/contracts';
import { expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { resolveWritingPrompt } from '../src/session/writing-reference-repo.js';
import { findStrokeContext } from '../src/session/stroke-context.js';
import { loadGraph } from '../src/graph/graph-repo.js';
import { testDb } from './db-helper.js';
import { drainingWork } from './draining-work.js';
import { publicAtomFields } from '../src/atom-row.js';

vi.mock('node:child_process', async (original) => {
  const actual = await original<typeof import('node:child_process')>();
  return { ...actual, spawn: vi.fn(actual.spawn) };
});

it('loads pinned full corpus and authentic references through Python, then grades canonical HTTP strokes', (context) => drainingWork(context, async (signal) => {
  const audioDir = await mkdtemp(join(tmpdir(), 'full-corpus-'));
  let now = new Date('2026-10-01T10:00:00Z');
  const app = buildApp({ db: testDb, userId: 'full-corpus', now: () => now, audioDir });
  try {
    const loading = performance.now();
    const result = JSON.parse(execFileSync('uv', ['run', '--python', '3.12', '--with', 'psycopg[binary]==3.2.10', 'python', '-m', 'seeder.test.export_browser_fixture', '--audio-dir', audioDir], { cwd: resolve('../..'), encoding: 'utf8' }));
    console.log(`full-corpus initialLoadMs=${Math.round(performance.now() - loading)}`);
    expect(result).toMatchObject({ digest: 'f223ba2f747a6f1b884a3aa033aea670786a356f8668bdb5367260772ee37831', atoms: 1482, references: 24, audioMappings: 1182 });
    expect(await testDb.composition.count()).toBe(4056);
    expect(await testDb.writingReference.count()).toBe(24);
    expect(await testDb.atom.count({ where: { id: { startsWith: 'component:ids:' } } })).toBe(0);
    // A stroke without a meaningful character cannot leave the guided learn step, so every stroke needs one.
    const contextAtoms = await testDb.atom.findMany({ select: { id: true, kind: true, form: true, label: true, meaning: true, pinyin: true, rank: true } });
    const contextGraph = await loadGraph(testDb);
    const strokes = contextAtoms.filter((atom) => atom.kind === 'stroke');
    expect(strokes).toHaveLength(24);
    expect(strokes.filter((atom) => findStrokeContext(atom.id, contextAtoms, contextGraph) === null).map((atom) => atom.id)).toEqual([]);
    const roots = await testDb.atom.findMany({ where: { kind: 'stroke' } });
    expect(roots).toHaveLength(24);
    for (const atom of roots) expect(await resolveWritingPrompt(testDb, atomSchema.parse(publicAtomFields(atom)))).toMatchObject({ mode: 'trace', representative: true });
    await testDb.user.create({ data: { id: 'full-corpus' } });
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const written = new Set<string>();
    for (let day = 0; day < 30 && written.size < roots.length; day++) {
      now = new Date(Date.parse('2026-10-01T10:00:00Z') + day * 86_400_000);
      const started = performance.now();
      const response = await fetch(`${address}/sessions`, { signal, method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      expect(response.status).toBe(201);
      expect(performance.now() - started).toBeLessThan(15_000);
      const session = await response.json() as SessionView;
      if (day === 0) expect(new Set(session.reps.map((rep) => rep.atom.kind))).toEqual(new Set(['stroke']));
      for (const rep of session.reps.filter((item) => item.isNew && item.atom.track === 'pinyin')) {
        const row = await testDb.atom.findUniqueOrThrow({ where: { id: rep.atom.id } });
        expect(row.introducedById, rep.atom.id).not.toBeNull();
        expect(await testDb.reviewState.count({ where: { userId: 'full-corpus', atomId: row.introducedById! } })).toBeGreaterThan(0);
      }
      for (const rep of session.reps) {
        let input: Answer;
        if (rep.drill === 'write-strokes') input = { kind: 'strokes', strokes: rep.writing!.medians };
        else if (rep.drill === 'recognize-choice') input = { kind: 'choice', choiceId: rep.atom.id };
        else if (rep.drill === 'assemble') input = { kind: 'assembly', slots: (await testDb.composition.findMany({ where: { parentId: rep.atom.id } })).map((edge) => ({ slotIndex: edge.slotIndex, atomId: edge.childId })) };
        else input = { kind: 'text', text: rep.atom.pinyin ?? rep.atom.form };
        const answer = await fetch(`${address}/sessions/${session.id}/reps/${rep.id}`, { signal, method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ answer: input, effort: 'easy' }) });
        expect(answer.status).toBe(200);
        expect(await answer.json()).toMatchObject({ correct: true, provenance: 'verified' });
        if (rep.drill === 'write-strokes' && rep.atom.kind === 'stroke') written.add(rep.atom.id);
      }
      expect((await fetch(`${address}/sessions/${session.id}/complete`, { signal, method: 'POST' })).status).toBe(200);
      console.log(`full-corpus day=${day} reps=${session.reps.length} writtenRoots=${written.size} elapsedMs=${Math.round(performance.now() - started)}`);
    }
    expect(written.size).toBe(roots.length);
    const snapshot = async () => ({
      reviews: await testDb.reviewState.findMany({ orderBy: { id: 'asc' } }),
      reps: await testDb.rep.findMany({ orderBy: { id: 'asc' } }),
      sessions: await testDb.session.findMany({ orderBy: { id: 'asc' } }),
      atoms: await testDb.atom.count(), edges: await testDb.composition.count(),
      mappings: await testDb.atom.count({ where: { audioBasename: { not: null } } }),
      digest: (await testDb.contentVersion.findUniqueOrThrow({ where: { id: 1 } })).activeGraphDigest,
    });
    const before = await snapshot();
    signal.throwIfAborted();
    const reloading = performance.now();
    execFileSync('uv', ['run', '--python', '3.12', '--with', 'psycopg[binary]==3.2.10', 'python', '-m', 'seeder.test.export_browser_fixture', '--audio-dir', audioDir], { cwd: resolve('../..'), encoding: 'utf8' });
    console.log(`full-corpus repeatLoadMs=${Math.round(performance.now() - reloading)}`);
    expect(await snapshot()).toEqual(before);
  } finally {
    await app.close();
    await rm(audioDir, { recursive: true, force: true });
  }
}), 300_000);

it('admits 16 distinct cold decodes while session, stats, and media stay within the transaction budget', (context) => drainingWork(context, async (signal) => {
  const audioDir = await mkdtemp(join(tmpdir(), 'cold-admission-'));
  let app = buildApp({ db: testDb, userId: 'cold', audioDir });
  try {
    execFileSync('uv', ['run', '--python', '3.12', '--with', 'psycopg[binary]==3.2.10', 'python', '-m', 'seeder.test.export_browser_fixture', '--audio-dir', audioDir], { cwd: resolve('../..'), encoding: 'utf8' });
    await testDb.user.create({ data: { id: 'cold' } });
    const atoms = await testDb.atom.findMany({ where: { kind: { in: ['initial', 'final', 'tone'] }, audioBasename: { not: null } }, orderBy: { id: 'asc' }, take: 16 });
    expect(atoms).toHaveLength(16);
    // A sound waits until its introducing character has review state, so a fresh learner gets no hear reps.
    // Starting the characters that introduce these clips (review state only, nothing mastered or due) lets the
    // cold session probe audio inside its transaction again, including two of the clips decoded cold below.
    const introducers = [...new Set(atoms.map((atom) => atom.introducedById).filter((id): id is string => id !== null))];
    expect(introducers).toHaveLength(16);
    await testDb.reviewState.createMany({ data: introducers.map((atomId) => ({ userId: 'cold', atomId, skill: 'recognize' })) });
    // Fresh randomized frequencies prove cache misses even after a Fastify restart.
    const frequency = 2000 + Math.floor(Math.random() * 1000);
    for (let i = 0; i < 16; i++) {
      const bytes = execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=${frequency + i * 31}:duration=0.25`, '-ar', '22050', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '160k', '-f', 'mp3', 'pipe:1']);
      await writeFile(join(audioDir, `cold-${i}.mp3`), bytes);
      await testDb.atom.update({ where: { id: atoms[i]!.id }, data: { audioBasename: `cold-${i}` } });
    }
    await app.listen({ host: '127.0.0.1', port: 0 });
    await app.close();
    app = buildApp({ db: testDb, userId: 'cold', audioDir });
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const { spawn } = await vi.importActual<typeof import('node:child_process')>('node:child_process');
    let active = 0;
    let maximum = 0;
    const launches: number[] = [];
    const started = performance.now();
    const spy = vi.mocked(childProcess.spawn).mockImplementation((...args: Parameters<typeof spawn>) => {
      const child = spawn(...args);
      launches.push(performance.now() - started);
      maximum = Math.max(maximum, ++active);
      child.once('close', () => { active--; });
      return child;
    });
    try {
      const requests = [
        ...atoms.map((atom, i) => [`media-${i}`, `/media/${encodeURIComponent(atom.id)}`, 'GET']),
        ['session', '/sessions', 'POST'], ['stats', '/stats', 'GET'],
      ];
      const results = await Promise.allSettled(requests.map(async ([name, path, method]) => {
        const start = performance.now();
        const response = await fetch(`${address}${path}`, { signal, method });
        await response.arrayBuffer();
        const elapsedMs = performance.now() - start;
        console.log(`cold ${name} status=${response.status} elapsedMs=${Math.round(elapsedMs)}`);
        expect(response.status).toBe(method === 'POST' ? 201 : 200);
        expect(elapsedMs).toBeLessThan(15_000);
      }));
      for (const result of results) if (result.status === 'rejected') throw result.reason;
      expect(launches.length).toBeGreaterThanOrEqual(16);
      expect(maximum).toBe(4);
      expect(launches[4]!).toBeGreaterThan(launches[0]!);
      expect(performance.now() - started).toBeLessThan(15_000);
      console.log(`cold decoderCount=${launches.length} maxActive=${maximum} fifthLaunchMs=${Math.round(launches[4]!)} lastLaunchMs=${Math.round(launches.at(-1)!)} totalMs=${Math.round(performance.now() - started)}`);
      expect(await testDb.rep.count({ where: { status: 'skipped' } })).toBe(0);
      expect(await testDb.rep.count({ where: { status: 'pending', skill: 'hear' } })).toBe(6);
      expect(await testDb.rep.count({ where: { status: 'pending', skill: 'hear', atomId: { in: atoms.map((atom) => atom.id) } } })).toBe(2);
    } finally { spy.mockImplementation(spawn); }
  } finally { await app.close(); await rm(audioDir, { recursive: true, force: true }); }
}), 120_000);

import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import {
  audioHealthPageSchema, contentHealthSchema, diagnosticsSnapshotSchema, progressNeighborhoodSchema,
  progressPageSchema, type HealthCategory,
} from '@app/contracts';
import { expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { requiresAudio } from '../src/content-health/health-repo.js';
import { testDb } from './db-helper.js';
import { drainingWork } from './draining-work.js';

const learner = 'corpus-reader';
const clock = new Date('2026-10-14T12:00:00.000Z');
const compare = (left: string, right: string) => (left < right ? -1 : left > right ? 1 : 0);
const occurrenceKey = (edge: { parentId: string; slotIndex: number; childId: string }) =>
  `${edge.parentId}\0${edge.slotIndex}\0${edge.childId}`;

async function learnerSnapshot() {
  return {
    users: await testDb.user.findMany({ orderBy: { id: 'asc' } }),
    reviews: await testDb.reviewState.findMany({ orderBy: { id: 'asc' } }),
    sessions: await testDb.session.findMany({ orderBy: { id: 'asc' } }),
    reps: await testDb.rep.findMany({ orderBy: { id: 'asc' } }),
  };
}

it('pages the real corpus within bounds, matches real occurrences, and never writes learner state', (context) => drainingWork(context, async (signal) => {
  const audioDir = await mkdtemp(join(tmpdir(), 'progress-health-corpus-'));
  const app = buildApp({ db: testDb, userId: learner, now: () => clock, audioDir });
  const get = async (url: string) => {
    signal.throwIfAborted();
    const response = await app.inject({ method: 'GET', url });
    expect(response.statusCode, `${url}: ${response.body}`).toBe(200);
    return response.json();
  };
  try {
    // The child inherits distinct DATABASE_URL and TEST_DATABASE_URL; the exporter validates the guard.
    const loaded = JSON.parse(execFileSync('uv', ['run', '--python', '3.12', '--with', 'psycopg[binary]==3.2.10', 'python', '-m', 'seeder.test.export_browser_fixture', '--audio-dir', audioDir], { cwd: resolve('../..'), encoding: 'utf8' }));
    expect(loaded.atoms).toBe(1482);

    // Nonempty learner history that every read endpoint must leave untouched.
    const stroke = await testDb.atom.findFirstOrThrow({ where: { kind: 'stroke' }, orderBy: { id: 'asc' } });
    await testDb.user.create({ data: { id: learner } });
    await testDb.reviewState.create({ data: { userId: learner, atomId: stroke.id, skill: 'write', verifiedSuccesses: 2, intervalDays: 1, reps: 2 } });
    await testDb.session.create({ data: { userId: learner, goalReps: 40, startedAt: clock,
      reps: { create: { position: 0, atomId: stroke.id, skill: 'write', drill: 'write-strokes', isNew: false, status: 'answered' } } } });
    const baseline = await learnerSnapshot();
    expect(baseline.users).toHaveLength(1);
    expect(baseline.reviews).toHaveLength(1);
    expect(baseline.sessions).toHaveLength(1);
    expect(baseline.reps).toHaveLength(1);

    // Catalog: every page is bounded and the union is the whole corpus.
    const seen = new Set<string>();
    let pages = 0;
    let cursor: string | null = null;
    do {
      const page = progressPageSchema.parse(await get(`/progress?state=all&limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`));
      expect(page.items.length).toBeLessThanOrEqual(50);
      for (const item of page.items) expect(seen.has(item.atom.id), item.atom.id).toBe(false);
      for (const item of page.items) seen.add(item.atom.id);
      pages += 1;
      cursor = page.nextCursor;
    } while (cursor);
    expect(seen.size).toBe(1482);
    expect(pages).toBe(Math.ceil(1482 / 50));
    expect(await learnerSnapshot()).toEqual(baseline);

    // Neighborhood: the paged union equals the real Composition occurrences in both directions.
    const [child] = await testDb.composition.groupBy({ by: ['childId'], _count: { _all: true }, orderBy: [{ _count: { childId: 'desc' } }, { childId: 'asc' }], take: 1 });
    const [parent] = await testDb.composition.groupBy({ by: ['parentId'], _count: { _all: true }, orderBy: [{ _count: { parentId: 'desc' } }, { parentId: 'asc' }], take: 1 });
    expect(child!._count._all).toBeGreaterThan(24);
    for (const [focus, direction] of [[child!.childId, 'builds'], [parent!.parentId, 'parts']] as const) {
      const real = (await testDb.composition.findMany({ where: direction === 'builds' ? { childId: focus } : { parentId: focus } }))
        .sort((a, b) => compare(a.parentId, b.parentId) || a.slotIndex - b.slotIndex || compare(a.childId, b.childId))
        .map(occurrenceKey);
      const cursorName = direction === 'builds' ? 'buildsCursor' : 'partsCursor';
      const paged: string[] = [];
      let next: string | null = null;
      let total = -1;
      do {
        const body = progressNeighborhoodSchema.parse(await get(`/progress/${encodeURIComponent(focus)}?limit=24${next ? `&${cursorName}=${encodeURIComponent(next)}` : ''}`));
        expect(body.parts.items.length).toBeLessThanOrEqual(24);
        expect(body.builds.items.length).toBeLessThanOrEqual(24);
        expect(body.nodes.length).toBeLessThanOrEqual(49);
        expect(new Set(body.nodes.map((node) => node.atom.id)).size).toBe(body.nodes.length);
        expect(body.parts.items.length + body.builds.items.length).toBeLessThanOrEqual(48);
        total = body[direction].total;
        paged.push(...body[direction].items.map(occurrenceKey));
        next = body[direction].nextCursor;
      } while (next);
      expect(total).toBe(real.length);
      expect(paged).toEqual(real);
      expect(new Set(paged).size).toBe(real.length);
    }
    expect(await learnerSnapshot()).toEqual(baseline);

    // Content health: every category is bounded and complete.
    let coverage = '';
    let decompositionCount = 0;
    for (const category of ['audio', 'orphans', 'mnemonics', 'decompositions'] as const satisfies readonly HealthCategory[]) {
      const ids = new Set<string>();
      let count = 0;
      let reported: number | null = -1;
      let health: string | null = null;
      do {
        const report = contentHealthSchema.parse(await get(`/content/health?category=${category}&limit=50${health ? `&cursor=${encodeURIComponent(health)}` : ''}`));
        expect(report.items.length).toBeLessThanOrEqual(50);
        for (const item of report.items) ids.add(item.id);
        count += report.items.length;
        reported = report.counts[category].issues;
        coverage = report.diagnosticsCoverage;
        health = report.nextCursor;
      } while (health);
      expect(ids.size, category).toBe(count);
      if (reported !== null) expect(count, category).toBe(reported);
      else expect(count, category).toBe(0);
      if (category === 'decompositions') decompositionCount = count;
    }
    // The real loader persists its snapshot, so the API must accept it as captured provenance.
    expect(coverage).toBe('captured');
    const version = await testDb.contentVersion.findUniqueOrThrow({ where: { id: 1 }, select: { diagnostics: true } });
    expect(decompositionCount).toBe(diagnosticsSnapshotSchema.parse(version.diagnostics).records.length);
    expect(await learnerSnapshot()).toEqual(baseline);

    // Audio file checks: at most 50 distinct files per page, covering every audio-required atom once.
    const required = (await testDb.atom.findMany()).filter((row) => requiresAudio({ kind: row.kind as never, pinyin: row.pinyin })).map((row) => row.id).sort(compare);
    const audioIds: string[] = [];
    let files: string | null = null;
    do {
      const page = audioHealthPageSchema.parse(await get(`/content/health/audio?limit=50${files ? `&cursor=${encodeURIComponent(files)}` : ''}`));
      expect(page.items.length).toBeLessThanOrEqual(50);
      expect(page.inspection.distinctFiles).toBeLessThanOrEqual(50);
      expect(page.items.map((item) => item.status)).not.toContain('missing');
      audioIds.push(...page.items.map((item) => item.atom.id));
      files = page.nextCursor;
    } while (files);
    expect(audioIds).toEqual(required);
    expect(await learnerSnapshot()).toEqual(baseline);
  } finally {
    await app.close();
    await rm(audioDir, { recursive: true, force: true });
  }
}), 300_000);

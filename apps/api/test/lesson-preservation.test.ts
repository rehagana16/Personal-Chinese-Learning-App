import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { testDb } from './db-helper.js';

it('applies the additive migration to a nonempty pre-pilot snapshot', async () => {
  await loadFixture(testDb);
  const now = new Date('2026-11-01T10:00:00Z');
  await testDb.session.create({ data: { id: 'old', userId: DEFAULT_USER_ID, goalReps: 40, startedAt: now, reps: { create: [
    { id: 'answered', atomId: 'stroke:heng', position: 0, skill: 'write', drill: 'write-strokes', status: 'answered',
      correct: true, rating: 'good', provenance: 'verified', answeredAt: now, dayKey: '2026-11-01' },
    { id: 'pending', atomId: 'stroke:shu', position: 1, skill: 'write', drill: 'write-strokes', isNew: true },
  ] } } });
  await testDb.reviewState.create({ data: {
    userId: DEFAULT_USER_ID, atomId: 'stroke:heng', skill: 'write', verifiedSuccesses: 1, reps: 1, dueAt: now,
  } });
  const migration = await readFile(new URL('../prisma/migrations/20261118010000_curated_lessons/migration.sql', import.meta.url), 'utf8');
  await testDb.$transaction(async (tx) => {
    // The connection-local tables model the old schema and disappear at commit.
    // Explicitly qualify their source to ensure the live test schema is read only.
    await tx.$executeRawUnsafe('CREATE TEMP TABLE "Session" ON COMMIT DROP AS SELECT * FROM public."Session"');
    await tx.$executeRawUnsafe('CREATE TEMP TABLE "Rep" ON COMMIT DROP AS SELECT * FROM public."Rep"');
    await tx.$executeRawUnsafe('ALTER TABLE pg_temp."Session" DROP COLUMN "lessonId", DROP COLUMN "lessonVersion", DROP COLUMN "lessonPhase", DROP COLUMN "lessonStep", DROP COLUMN "lessonPracticePassed", DROP COLUMN "lessonRound"');
    await tx.$executeRawUnsafe('ALTER TABLE pg_temp."Rep" DROP COLUMN "lessonQuestionId", DROP COLUMN "lessonRound", DROP COLUMN "lessonChoiceOrder"');
    await tx.$executeRawUnsafe('SET LOCAL search_path TO pg_temp,public');

    const historyBefore = await tx.$queryRaw`SELECT to_jsonb(s) AS row FROM pg_temp."Session" s ORDER BY id`;
    const repsBefore = await tx.$queryRaw`SELECT to_jsonb(r) AS row FROM pg_temp."Rep" r ORDER BY id`;
    const reviewsBefore = await tx.$queryRaw`SELECT to_jsonb(r) AS row FROM public."ReviewState" r ORDER BY id`;
    const graphBefore = await tx.$queryRaw`SELECT (SELECT count(*) FROM public."Atom") AS atoms,
      (SELECT count(*) FROM public."Composition") AS edges, (SELECT "activeGraphDigest" FROM public."ContentVersion" WHERE id = 1) AS digest`;

    for (const statement of migration.split(';').filter((sql) => sql.trim())) await tx.$executeRawUnsafe(statement);
    expect(await tx.$queryRaw`SELECT to_jsonb(s) - ARRAY['lessonId', 'lessonVersion', 'lessonPhase', 'lessonStep', 'lessonPracticePassed', 'lessonRound'] AS row
      FROM pg_temp."Session" s ORDER BY id`).toEqual(historyBefore);
    expect(await tx.$queryRaw`SELECT to_jsonb(r) - ARRAY['lessonQuestionId', 'lessonRound', 'lessonChoiceOrder'] AS row
      FROM pg_temp."Rep" r ORDER BY id`).toEqual(repsBefore);
    expect(await tx.$queryRaw`SELECT to_jsonb(r) AS row FROM public."ReviewState" r ORDER BY id`).toEqual(reviewsBefore);
    expect(await tx.$queryRaw`SELECT (SELECT count(*) FROM public."Atom") AS atoms,
      (SELECT count(*) FROM public."Composition") AS edges, (SELECT "activeGraphDigest" FROM public."ContentVersion" WHERE id = 1) AS digest`).toEqual(graphBefore);
    expect(await tx.$queryRaw`SELECT "lessonId", "lessonStep", "lessonRound", "lessonPracticePassed" FROM pg_temp."Session"`)
      .toEqual([{ lessonId: null, lessonStep: 0, lessonRound: 0, lessonPracticePassed: false }]);
  });
});

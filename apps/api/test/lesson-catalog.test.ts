import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { atomSchema } from '@app/contracts';
import { expect, it } from 'vitest';
import { pilotChapter } from '../src/lesson/pilot.js';
import { getLessonDefinition } from '../src/lesson/catalog.js';
import { publicAtomFields } from '../src/atom-row.js';
import { hasUsableAudio } from '../src/media/routes.js';
import { resolveWritingPrompt } from '../src/session/writing-reference-repo.js';
import { testDb } from './db-helper.js';
import { drainingWork } from './draining-work.js';

it('defines the three approved lessons, quiz sizes and nine assessed pairs', () => {
  const lessons = pilotChapter.lessons;
  expect(lessons.map(({ id, prerequisiteLessonIds, quiz }) => [id, prerequisiteLessonIds, quiz.length])).toEqual([
    ['first-numbers-1-1', [], 6],
    ['first-numbers-1-2', ['first-numbers-1-1'], 4],
    ['first-numbers-1-3', ['first-numbers-1-2'], 5],
  ]);
  const pairs = new Set(lessons.flatMap(({ quiz }) => quiz.map(({ targetAtomId, skill }) => targetAtomId + '/' + skill)));
  expect([...pairs].sort()).toEqual([
    'character:u4e00/recognize', 'character:u4e00/write',
    'character:u4e09/recognize', 'character:u4e09/write',
    'character:u4e8c/recognize', 'character:u4e8c/write',
    'syllable:er4/hear', 'syllable:san1/hear', 'syllable:yi1/hear',
  ]);
  expect(getLessonDefinition('first-numbers-1-1', 2)).toBeNull();
  expect([1, 2, 3].map((n) => lessons[0]!.quiz.filter((question) => 'number' in question && question.number === n).length)).toEqual([2, 2, 2]);
});

it('resolves authored targets, correct choices, audio and geometry against the pinned corpus', (context) => drainingWork(context, async () => {
  const audioDir = await mkdtemp(join(tmpdir(), 'lesson-catalog-'));
  try {
    execFileSync('uv', ['run', '--python', '3.12', '--with', 'psycopg[binary]==3.2.10', 'python', '-m', 'seeder.test.export_browser_fixture', '--audio-dir', audioDir], { cwd: resolve('../..') });
    expect(await testDb.atom.count()).toBe(1482);
    for (const lesson of pilotChapter.lessons) {
      for (const question of [...lesson.quiz, ...lesson.corrections.map(({ question }) => question)]) {
        const row = await testDb.atom.findUniqueOrThrow({ where: { id: question.targetAtomId } });
        if (question.correctChoiceId) expect(question.choiceIds).toContain(question.correctChoiceId);
        if (question.skill === 'hear') expect(await hasUsableAudio(row.audioBasename, audioDir), row.id).toBe(true);
        if (question.skill === 'write' && 'number' in question) {
          const prompt = await resolveWritingPrompt(testDb, atomSchema.parse(publicAtomFields(row)));
          expect(prompt?.medians).toHaveLength(question.number);
        }
      }
    }
    expect(await testDb.writingReference.findUnique({ where: { atomId: 'stroke:horizontal' } })).not.toBeNull();
  } finally {
    await rm(audioDir, { recursive: true, force: true });
  }
}));

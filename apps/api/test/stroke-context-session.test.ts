import { expect, it } from 'vitest';
import { loadFixture } from '../src/fixtures/load-fixture.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { startSession } from '../src/session/session-service.js';
import { testDb } from './db-helper.js';

it('previews a meaningful character through the real component path without unlocking it', async () => {
  await loadFixture(testDb);
  const session = await startSession(testDb, DEFAULT_USER_ID, new Date('2026-10-18T10:00:00Z'), undefined, { writing: true, guided: true });
  const stroke = session.reps.find((rep) => rep.atom.id === 'stroke:heng');
  expect(stroke).toBeDefined();
  expect(stroke).toMatchObject({
    guidedPhase: 'learn',
    strokeContext: {
      character: { id: 'character:ming', meaning: 'bright, clear' },
      path: [{ id: 'stroke:heng' }, { id: 'component:ri' }, { id: 'character:ming' }],
    },
  });
  expect(session.reps.some((rep) => rep.atom.id === 'character:ming')).toBe(false);
});

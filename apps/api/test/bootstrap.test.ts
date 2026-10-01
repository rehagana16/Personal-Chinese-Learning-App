import { expect, it } from 'vitest';
import { bootstrapDefaultLearner } from '../src/bootstrap.js';
import { DEFAULT_USER_ID } from '../src/fixtures/fixture-graph.js';
import { testDb } from './db-helper.js';

it('bootstraps only the default learner, idempotently', async () => {
  await bootstrapDefaultLearner(testDb);
  await bootstrapDefaultLearner(testDb);
  expect(await testDb.user.count()).toBe(1);
  expect(await testDb.user.findUnique({ where: { id: DEFAULT_USER_ID } })).not.toBeNull();
  expect(await testDb.atom.count()).toBe(0);
});

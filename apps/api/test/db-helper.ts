import { afterAll, beforeEach } from 'vitest';
import { createPrismaClient } from '../src/db.js';

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error('TEST_DATABASE_URL must be set to run API tests');
}

export const testDb = createPrismaClient(url);

beforeEach(async () => {
  await testDb.$executeRawUnsafe(
    'TRUNCATE TABLE "ReviewState", "Composition", "Atom", "User" RESTART IDENTITY CASCADE',
  );
});

afterAll(async () => {
  await testDb.$disconnect();
});

import { Prisma } from '@prisma/client';
import { afterAll, beforeEach } from 'vitest';
import { createPrismaClient } from '../src/db.js';

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error('TEST_DATABASE_URL must be set to run API tests');
}

/**
 * These tests TRUNCATE every table before each case, which is irreversible.
 * Refuse to run unless the target is clearly a dedicated test database, so a
 * mistyped .env cannot wipe development data.
 */
if (url === process.env.DATABASE_URL) {
  throw new Error(
    'TEST_DATABASE_URL must not equal DATABASE_URL: these tests truncate every table',
  );
}

const databaseName = new URL(url).pathname.replace(/^\//, '');
if (!databaseName.endsWith('_test')) {
  throw new Error(
    `refusing to run destructive tests against database "${databaseName}": its name must end in _test`,
  );
}

export const testDb = createPrismaClient(url);

beforeEach(async () => {
  await testDb.$executeRawUnsafe(
    'TRUNCATE TABLE "ReviewState", "Composition", "Atom", "User" RESTART IDENTITY CASCADE',
  );
  await testDb.contentVersion.update({
    where: { id: 1 },
    data: { activeGraphDigest: null, sourceHashes: {}, diagnostics: Prisma.DbNull },
  });
});

afterAll(async () => {
  await testDb.$disconnect();
});

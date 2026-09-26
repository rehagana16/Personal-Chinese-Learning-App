import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    pool: 'forks',
    fileParallelism: false,
    // Docker/Postgres integration tests can exceed Vitest's 5s default on Windows.
    testTimeout: 30_000,
    setupFiles: ['./test/db-helper.ts'],
  },
});

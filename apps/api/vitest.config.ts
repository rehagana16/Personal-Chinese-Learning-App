import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    pool: 'forks',
    fileParallelism: false,
    setupFiles: ['./test/db-helper.ts'],
  },
});

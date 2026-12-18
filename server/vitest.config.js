import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    // One in-memory MongoDB per test file; run files one at a time to keep it light.
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 60000,
  },
});

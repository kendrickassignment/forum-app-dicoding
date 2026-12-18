import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    setupFiles: ['./tests/setup.js'],
    coverage: {
      thresholds: { 100: true },
      include: ['src/**/*.js'],
      exclude: ['**/_test/**'],
      reporter: ['text', 'json-summary'],
    },
    fileParallelism: false,
  },
});

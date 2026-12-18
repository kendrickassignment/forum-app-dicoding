import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    coverage: { include: ['src/**/*.js'], exclude: ['**/_test/**'], reporter: ['text', 'json-summary'] },
    fileParallelism: false,
  },
});

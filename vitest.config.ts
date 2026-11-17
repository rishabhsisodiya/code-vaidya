import { defineConfig } from 'vitest/config';

// Each workspace has its own vitest.config.ts; `npm run test` runs them all from the root.
export default defineConfig({
  test: {
    projects: ['packages/*', 'apps/*'],
  },
});

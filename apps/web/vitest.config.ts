import { fileURLToPath } from 'node:url';
import { defineProject } from 'vitest/config';

export default defineProject({
  resolve: {
    conditions: ['@codevaidya/source'],
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  ssr: { resolve: { conditions: ['@codevaidya/source'] } },
  test: { name: 'web', environment: 'node', include: ['src/**/*.test.ts'] },
});

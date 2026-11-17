import { defineProject } from 'vitest/config';

export default defineProject({
  resolve: { conditions: ['@codevaidya/source'] },
  ssr: { resolve: { conditions: ['@codevaidya/source'] } },
  test: { name: 'db', environment: 'node' },
});

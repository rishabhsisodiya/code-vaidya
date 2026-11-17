import swc from 'unplugin-swc';
import { defineProject } from 'vitest/config';

// SWC instead of esbuild so Nest's decorator metadata (constructor injection) is emitted.
export default defineProject({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  resolve: { conditions: ['@codevaidya/source'] },
  ssr: { resolve: { conditions: ['@codevaidya/source'] } },
  test: { name: 'api', environment: 'node', include: ['src/**/*.test.ts', 'test/**/*.test.ts'] },
});

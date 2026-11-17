import { defineConfig } from 'tsup';

// One ESM build for bundlers, one IIFE build (global `CodeVaidya`) for a plain <script> tag.
export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: ['esm', 'iife'],
  globalName: 'CodeVaidya',
  target: 'es2019',
  platform: 'browser',
  dts: true,
  minify: true,
  sourcemap: true,
  clean: true,
});

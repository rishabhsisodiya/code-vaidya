import { readFileSync } from 'node:fs';

/** The api package version; resolves the same from src/ (tests) and dist/ (runtime). */
export const API_VERSION = (
  JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
    version: string;
  }
).version;

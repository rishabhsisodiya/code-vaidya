import { loadEnv, LOG_LEVELS } from '@codevaidya/shared';
import { z } from 'zod';

const webEnvSchema = z.object({
  /** Where the web server reaches the API (internal URL on the VPS). */
  API_BASE_URL: z.url().default('http://localhost:4000'),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
});

export type WebEnv = z.output<typeof webEnvSchema>;

let cached: WebEnv | undefined;

/** Server-side env, validated on first use; an invalid value names the variable. */
export function webEnv(): WebEnv {
  cached ??= loadEnv(webEnvSchema);
  return cached;
}

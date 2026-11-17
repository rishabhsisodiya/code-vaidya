import { LOG_REDACT_PATHS } from '@codevaidya/shared';
import pino from 'pino';
import { webEnv } from './env';

/** Server-side logger for the web app (rule L1). JSON lines, picked up by PM2. */
export const logger = pino({
  level: webEnv().LOG_LEVEL,
  base: { service: 'web' },
  redact: { paths: LOG_REDACT_PATHS, censor: '[redacted]' },
});

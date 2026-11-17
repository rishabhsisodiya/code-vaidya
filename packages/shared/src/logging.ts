import type { LogLevel } from './env.js';

/** Paths pino must never print. Request bodies are not logged at all (rule L7). */
export const LOG_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  '*.password',
  '*.token',
  '*.secret',
];

export interface BaseLoggerOptions {
  level: LogLevel;
  base: { service: string };
  redact: { paths: string[]; censor: string };
  transport?: { target: string; options: Record<string, unknown> };
}

/** pino options shared by every server process, so api and worker log the same way. */
export function baseLoggerOptions(opts: {
  service: string;
  level: LogLevel;
  pretty: boolean;
}): BaseLoggerOptions {
  return {
    level: opts.level,
    base: { service: opts.service },
    redact: { paths: LOG_REDACT_PATHS, censor: '[redacted]' },
    ...(opts.pretty
      ? { transport: { target: 'pino-pretty', options: { singleLine: true, colorize: true } } }
      : {}),
  };
}

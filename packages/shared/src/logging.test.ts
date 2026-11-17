import { describe, expect, it } from 'vitest';
import { baseLoggerOptions, LOG_REDACT_PATHS } from './logging.js';

describe('baseLoggerOptions', () => {
  it('redacts auth headers and cookies', () => {
    const opts = baseLoggerOptions({ service: 'api', level: 'info', pretty: false });
    expect(opts.redact.paths).toBe(LOG_REDACT_PATHS);
    expect(opts.redact.paths).toEqual(
      expect.arrayContaining(['req.headers.authorization', 'req.headers.cookie']),
    );
    expect(opts.base).toEqual({ service: 'api' });
    expect(opts.transport).toBeUndefined();
  });

  it('adds pino-pretty only when asked', () => {
    const opts = baseLoggerOptions({ service: 'worker', level: 'debug', pretty: true });
    expect(opts.transport?.target).toBe('pino-pretty');
    expect(opts.level).toBe('debug');
  });
});

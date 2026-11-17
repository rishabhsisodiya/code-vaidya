import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  baseEnvSchema,
  EnvValidationError,
  loadEnv,
  loadEnvOrExit,
  serverEnvSchema,
} from './env.js';

const valid = {
  DATABASE_URL: 'postgresql://cv:cv@localhost:5432/code_vaidya',
  WORKSPACE_ID: '0193a1c4-7f3e-7c2a-9b1d-3f5e8a2c4d6e',
};

describe('loadEnv', () => {
  it('returns typed values with defaults applied', () => {
    const env = loadEnv(baseEnvSchema, valid);
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      LOG_LEVEL: 'info',
      GIT_COMMIT: 'unknown',
      ...valid,
    });
  });

  it('names every missing variable', () => {
    expect(() => loadEnv(baseEnvSchema, {})).toThrowError(EnvValidationError);
    try {
      loadEnv(baseEnvSchema, {});
    } catch (error) {
      const issues = (error as EnvValidationError).issues;
      expect(issues).toContain('DATABASE_URL is missing');
      expect(issues).toContain('WORKSPACE_ID is missing');
    }
  });

  it('treats an empty string as missing', () => {
    expect(() => loadEnv(baseEnvSchema, { ...valid, WORKSPACE_ID: '' })).toThrowError(
      /WORKSPACE_ID is missing/,
    );
  });

  it('rejects an invalid value and names it', () => {
    expect(() => loadEnv(baseEnvSchema, { ...valid, DATABASE_URL: 'mysql://x' })).toThrowError(
      /DATABASE_URL:/,
    );
  });

  it('rejects debug logging in production (rule L8)', () => {
    expect(() =>
      loadEnv(baseEnvSchema, { ...valid, NODE_ENV: 'production', LOG_LEVEL: 'debug' }),
    ).toThrowError(/LOG_LEVEL/);
  });

  it('works with an app-specific extension of the schema', () => {
    const schema = serverEnvSchema({ API_PORT: z.coerce.number().int().positive() });
    expect(loadEnv(schema, { ...valid, API_PORT: '4000' })).toMatchObject({ API_PORT: 4000 });
    expect(() => loadEnv(schema, valid)).toThrowError(/API_PORT is missing/);
  });
});

describe('loadEnvOrExit', () => {
  it('writes the problems to stderr and exits with code 1', () => {
    const stderr = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const exit = vi.fn(() => {
      throw new Error('exited');
    }) as unknown as (code: number) => never;

    expect(() => loadEnvOrExit(baseEnvSchema, {}, exit)).toThrowError('exited');
    expect(exit).toHaveBeenCalledWith(1);
    expect(stderr).toHaveBeenCalledWith(expect.stringContaining('DATABASE_URL is missing'));
    stderr.mockRestore();
  });
});

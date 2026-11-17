import { loadEnv } from '@codevaidya/shared';
import { describe, expect, it } from 'vitest';
import { apiEnvSchema } from './env.js';

const valid = {
  DATABASE_URL: 'postgresql://cv:cv@localhost:5432/code_vaidya',
  WORKSPACE_ID: '0193a1c4-7f3e-7c2a-9b1d-3f5e8a2c4d6e',
};

describe('apiEnvSchema', () => {
  it('defaults API_PORT to 4000 and coerces strings', () => {
    expect(loadEnv(apiEnvSchema, valid).API_PORT).toBe(4000);
    expect(loadEnv(apiEnvSchema, { ...valid, API_PORT: '4100' }).API_PORT).toBe(4100);
  });

  it('fails fast and names the missing variables', () => {
    expect(() => loadEnv(apiEnvSchema, { API_PORT: '4000' })).toThrowError(
      /DATABASE_URL is missing[\s\S]*WORKSPACE_ID is missing/,
    );
  });

  it('binds to loopback unless told otherwise', () => {
    expect(loadEnv(apiEnvSchema, valid).API_HOST).toBe('127.0.0.1');
  });

  it('rejects an out-of-range port', () => {
    expect(() => loadEnv(apiEnvSchema, { ...valid, API_PORT: '70000' })).toThrowError(/API_PORT/);
  });
});

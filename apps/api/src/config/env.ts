import { serverEnvSchema } from '@codevaidya/shared';
import { z } from 'zod';

export const apiEnvSchema = serverEnvSchema({
  API_PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  /** Loopback by default: on the VPS only Nginx may reach the API. */
  API_HOST: z.string().min(1).default('127.0.0.1'),
});

export type ApiEnv = z.output<typeof apiEnvSchema>;

/** DI token for the validated env. */
export const API_ENV = Symbol('API_ENV');

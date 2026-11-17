import { serverEnvSchema } from '@codevaidya/shared';
import { z } from 'zod';

export const workerEnvSchema = serverEnvSchema({
  /** Cron for the heartbeat job (UTC). Default: every 5 minutes. */
  HEARTBEAT_CRON: z.string().min(1).default('*/5 * * * *'),
});

export type WorkerEnv = z.output<typeof workerEnvSchema>;

/** DI token for the validated env. */
export const WORKER_ENV = Symbol('WORKER_ENV');

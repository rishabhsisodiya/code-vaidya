import { z } from 'zod';

/** Response of GET /v1/health. Shared so the web app validates exactly what the API sends. */
export const healthResponseSchema = z.object({
  status: z.enum(['ok', 'error']),
  version: z.string(),
  commit: z.string(),
  db: z.enum(['ok', 'error']),
  worker: z.object({
    /** ISO time of the worker's last heartbeat job, or null if it has not run yet. */
    lastHeartbeat: z.iso.datetime().nullable(),
  }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

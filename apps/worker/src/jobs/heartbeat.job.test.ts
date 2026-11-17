import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '@codevaidya/db';
import type { PinoLogger } from 'nestjs-pino';
import type { WorkerEnv } from '../config/env.js';
import { HeartbeatJob } from './heartbeat.job.js';

const env = { WORKSPACE_ID: '0193a1c4-7f3e-7c2a-9b1d-3f5e8a2c4d6e' } as WorkerEnv;

function setup(upsert = vi.fn().mockResolvedValue({})) {
  const logger = { info: vi.fn(), error: vi.fn() };
  const prisma = { appMeta: { upsert } } as unknown as PrismaClient;
  const job = new HeartbeatJob(prisma, env, logger as unknown as PinoLogger);
  return { job, upsert, logger };
}

describe('HeartbeatJob', () => {
  it('writes last_heartbeat to app_meta for the workspace and logs it', async () => {
    const { job, upsert, logger } = setup();
    const now = new Date('2026-11-17T09:05:00.000Z');

    await job.run(now);

    expect(upsert).toHaveBeenCalledWith({
      where: { workspaceId_key: { workspaceId: env.WORKSPACE_ID, key: 'worker.last_heartbeat' } },
      create: {
        workspaceId: env.WORKSPACE_ID,
        key: 'worker.last_heartbeat',
        value: now.toISOString(),
      },
      update: { value: now.toISOString() },
    });
    expect(logger.info).toHaveBeenCalledWith({ at: now.toISOString() }, 'heartbeat');
  });

  it('logs the error with context and rethrows so pg-boss retries', async () => {
    const failure = new Error('db down');
    const { job, logger } = setup(vi.fn().mockRejectedValue(failure));

    await expect(job.run()).rejects.toBe(failure);
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({ err: failure, workspaceId: env.WORKSPACE_ID }),
      'heartbeat: could not write app_meta',
    );
    expect(logger.info).not.toHaveBeenCalled();
  });
});

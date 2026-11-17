import { type PrismaClient } from '@codevaidya/db';
import { APP_META_KEYS } from '@codevaidya/shared';
import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { WORKER_ENV, type WorkerEnv } from '../config/env.js';
import { PRISMA } from '@codevaidya/db/nest';

/** system.heartbeat: proves the worker and its queue run. Writes the time to app_meta. */
@Injectable()
export class HeartbeatJob {
  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    @Inject(WORKER_ENV) private readonly env: WorkerEnv,
    @InjectPinoLogger(HeartbeatJob.name) private readonly logger: PinoLogger,
  ) {}

  async run(now: Date = new Date()): Promise<void> {
    const value = now.toISOString();
    const { WORKSPACE_ID: workspaceId } = this.env;
    const key = APP_META_KEYS.workerLastHeartbeat;
    try {
      await this.prisma.appMeta.upsert({
        where: { workspaceId_key: { workspaceId, key } },
        create: { workspaceId, key, value },
        update: { value },
      });
    } catch (err) {
      // Log with context and rethrow, so pg-boss marks the job failed and retries it.
      this.logger.error({ err, workspaceId, key }, 'heartbeat: could not write app_meta');
      throw err;
    }
    this.logger.info({ at: value }, 'heartbeat');
  }
}

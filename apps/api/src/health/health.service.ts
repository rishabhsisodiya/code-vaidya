import { type PrismaClient } from '@codevaidya/db';
import { APP_META_KEYS, type HealthResponse } from '@codevaidya/shared';
import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { API_ENV, type ApiEnv } from '../config/env.js';
import { API_VERSION } from '../config/version.js';
import { PRISMA } from '@codevaidya/db/nest';

@Injectable()
export class HealthService {
  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    @Inject(API_ENV) private readonly env: ApiEnv,
    @InjectPinoLogger(HealthService.name) private readonly logger: PinoLogger,
  ) {}

  async check(): Promise<HealthResponse> {
    const base = { version: API_VERSION, commit: this.env.GIT_COMMIT };
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (err) {
      this.logger.error({ err }, 'health check: database query failed');
      return { ...base, status: 'error', db: 'error', worker: { lastHeartbeat: null } };
    }
    return {
      ...base,
      status: 'ok',
      db: 'ok',
      worker: { lastHeartbeat: await this.lastWorkerHeartbeat() },
    };
  }

  /** Reported, not judged: a missing heartbeat does not make the API unhealthy. */
  private async lastWorkerHeartbeat(): Promise<string | null> {
    try {
      const row = await this.prisma.appMeta.findUnique({
        where: {
          workspaceId_key: {
            workspaceId: this.env.WORKSPACE_ID,
            key: APP_META_KEYS.workerLastHeartbeat,
          },
        },
      });
      return row?.value ?? null;
    } catch (err) {
      // e.g. migrations not applied yet; the db itself answered SELECT 1.
      this.logger.warn({ err }, 'health check: could not read worker heartbeat');
      return null;
    }
  }
}

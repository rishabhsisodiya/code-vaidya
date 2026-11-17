import { QUEUES } from '@codevaidya/shared';
import {
  Inject,
  Injectable,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { PgBoss } from 'pg-boss';
import { WORKER_ENV, type WorkerEnv } from '../config/env.js';
import { HeartbeatJob } from '../jobs/heartbeat.job.js';

/** The subset of PgBoss this service uses; lets tests pass a fake. */
export type Boss = Pick<
  PgBoss,
  'start' | 'stop' | 'createQueue' | 'schedule' | 'work' | 'send' | 'on'
>;

export const BOSS = Symbol('BOSS');

export function createBoss(env: WorkerEnv): Boss {
  return new PgBoss({ connectionString: env.DATABASE_URL, application_name: 'cv-worker' });
}

/** Starts pg-boss, registers queues, schedules and workers, and stops it on shutdown. */
@Injectable()
export class BossService implements OnApplicationBootstrap, OnApplicationShutdown {
  constructor(
    @Inject(BOSS) private readonly boss: Boss,
    @Inject(WORKER_ENV) private readonly env: WorkerEnv,
    private readonly heartbeat: HeartbeatJob,
    @InjectPinoLogger(BossService.name) private readonly logger: PinoLogger,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    this.boss.on('error', (err: Error) => this.logger.error({ err }, 'pg-boss error'));
    await this.boss.start();

    await this.boss.createQueue(QUEUES.heartbeat);
    await this.boss.schedule(QUEUES.heartbeat, this.env.HEARTBEAT_CRON);
    await this.boss.work(QUEUES.heartbeat, async () => {
      await this.heartbeat.run();
    });
    // Run once at start so a fresh deploy shows a heartbeat without waiting for the cron.
    await this.boss.send(QUEUES.heartbeat);

    this.logger.info(
      { queues: Object.values(QUEUES), heartbeatCron: this.env.HEARTBEAT_CRON },
      'worker started',
    );
  }

  async onApplicationShutdown(signal?: string): Promise<void> {
    this.logger.info({ signal }, 'worker stopping');
    await this.boss.stop({ graceful: true });
  }
}

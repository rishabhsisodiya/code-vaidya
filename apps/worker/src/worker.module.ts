import { baseLoggerOptions } from '@codevaidya/shared';
import { type DynamicModule, Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { WORKER_ENV, type WorkerEnv } from './config/env.js';
import { HeartbeatJob } from './jobs/heartbeat.job.js';
import { PrismaModule } from '@codevaidya/db/nest';
import { BOSS, BossService, createBoss } from './queue/boss.service.js';

@Module({})
export class WorkerModule {
  static register(env: WorkerEnv): DynamicModule {
    return {
      module: WorkerModule,
      global: true,
      imports: [
        LoggerModule.forRoot({
          pinoHttp: baseLoggerOptions({
            service: 'worker',
            level: env.LOG_LEVEL,
            pretty: env.NODE_ENV === 'development',
          }),
        }),
        PrismaModule.forRoot(env.DATABASE_URL),
      ],
      providers: [
        { provide: WORKER_ENV, useValue: env },
        { provide: BOSS, inject: [WORKER_ENV], useFactory: createBoss },
        HeartbeatJob,
        BossService,
      ],
      exports: [WORKER_ENV],
    };
  }
}

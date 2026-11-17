import { QUEUES } from '@codevaidya/shared';
import { Test } from '@nestjs/testing';
import { getLoggerToken } from 'nestjs-pino';
import { describe, expect, it, vi } from 'vitest';
import { WORKER_ENV, type WorkerEnv } from '../config/env.js';
import { HeartbeatJob } from '../jobs/heartbeat.job.js';
import { BOSS, BossService } from './boss.service.js';

function fakeBoss() {
  const handlers = new Map<string, () => Promise<void>>();
  return {
    handlers,
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn().mockResolvedValue(undefined),
    createQueue: vi.fn().mockResolvedValue(undefined),
    schedule: vi.fn().mockResolvedValue(undefined),
    send: vi.fn().mockResolvedValue('job-1'),
    on: vi.fn(),
    work: vi.fn((name: string, handler: () => Promise<void>) => {
      handlers.set(name, handler);
      return Promise.resolve('worker-1');
    }),
  };
}

async function setup() {
  const boss = fakeBoss();
  const heartbeat = { run: vi.fn().mockResolvedValue(undefined) };
  const logger = { info: vi.fn(), error: vi.fn() };
  const moduleRef = await Test.createTestingModule({
    providers: [
      BossService,
      { provide: BOSS, useValue: boss },
      { provide: WORKER_ENV, useValue: { HEARTBEAT_CRON: '*/5 * * * *' } as WorkerEnv },
      { provide: HeartbeatJob, useValue: heartbeat },
      { provide: getLoggerToken(BossService.name), useValue: logger },
    ],
  }).compile();
  return { service: moduleRef.get(BossService), boss, heartbeat, logger };
}

describe('BossService', () => {
  it('creates the heartbeat queue, schedules it every 5 minutes and runs it once at start', async () => {
    const { service, boss } = await setup();

    await service.onApplicationBootstrap();

    expect(boss.start).toHaveBeenCalled();
    expect(boss.createQueue).toHaveBeenCalledWith(QUEUES.heartbeat);
    expect(boss.schedule).toHaveBeenCalledWith(QUEUES.heartbeat, '*/5 * * * *');
    expect(boss.work).toHaveBeenCalledWith(QUEUES.heartbeat, expect.any(Function));
    expect(boss.send).toHaveBeenCalledWith(QUEUES.heartbeat);
  });

  it('runs HeartbeatJob when the queue delivers a job', async () => {
    const { service, boss, heartbeat } = await setup();
    await service.onApplicationBootstrap();

    await boss.handlers.get(QUEUES.heartbeat)?.();

    expect(heartbeat.run).toHaveBeenCalledTimes(1);
  });

  it('logs pg-boss errors', async () => {
    const { service, boss, logger } = await setup();
    await service.onApplicationBootstrap();

    const [event, listener] = boss.on.mock.calls[0] as [string, (err: Error) => void];
    const err = new Error('pool error');
    listener(err);

    expect(event).toBe('error');
    expect(logger.error).toHaveBeenCalledWith({ err }, 'pg-boss error');
  });

  it('stops pg-boss gracefully on shutdown', async () => {
    const { service, boss } = await setup();
    await service.onApplicationShutdown('SIGTERM');
    expect(boss.stop).toHaveBeenCalledWith({ graceful: true });
  });

  it('only uses queue names pg-boss accepts', () => {
    for (const name of Object.values(QUEUES)) expect(name).toMatch(/^[\w.\-/]+$/);
  });
});

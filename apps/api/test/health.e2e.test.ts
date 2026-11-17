import { type INestApplication } from '@nestjs/common';
import { healthResponseSchema } from '@codevaidya/shared';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, buildTestApp, type FakePrisma } from './helpers.js';

const { version } = (await import('../package.json', { with: { type: 'json' } })).default;

function fakePrisma(overrides: Partial<FakePrisma> = {}): FakePrisma {
  return {
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    $disconnect: vi.fn().mockResolvedValue(undefined),
    appMeta: { findUnique: vi.fn().mockResolvedValue(null) },
    ...overrides,
  };
}

describe('GET /v1/health', () => {
  let app: INestApplication | undefined;
  afterEach(async () => {
    await app?.close();
    app = undefined;
  });

  it('returns 200 with db ok, version and commit when the database answers', async () => {
    const prisma = fakePrisma({
      appMeta: { findUnique: vi.fn().mockResolvedValue({ value: '2026-11-17T09:00:00.000Z' }) },
    });
    app = await buildTestApp({ prisma });

    const res = await api(app).get('/v1/health').expect(200);

    expect(healthResponseSchema.parse(res.body)).toEqual({
      status: 'ok',
      version,
      commit: 'abc1234',
      db: 'ok',
      worker: { lastHeartbeat: '2026-11-17T09:00:00.000Z' },
    });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(res.headers['x-request-id']).toMatch(/^[\w-]+$/);
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('returns 503 with db error when SELECT 1 fails', async () => {
    app = await buildTestApp({
      prisma: fakePrisma({ $queryRaw: vi.fn().mockRejectedValue(new Error('connection refused')) }),
    });

    const res = await api(app).get('/v1/health').expect(503);

    expect(res.body).toMatchObject({ status: 'error', db: 'error' });
    expect(JSON.stringify(res.body)).not.toContain('connection refused');
  });

  it('stays ok when the heartbeat row cannot be read (e.g. before migrations)', async () => {
    app = await buildTestApp({
      prisma: fakePrisma({
        appMeta: { findUnique: vi.fn().mockRejectedValue(new Error('relation does not exist')) },
      }),
    });

    const res = await api(app).get('/v1/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'ok', worker: { lastHeartbeat: null } });
  });

  it('keeps a well-formed incoming x-request-id', async () => {
    app = await buildTestApp({ prisma: fakePrisma() });
    const res = await api(app).get('/v1/health').set('x-request-id', 'nginx-req-42').expect(200);
    expect(res.headers['x-request-id']).toBe('nginx-req-42');
  });

  it('serves nothing outside /v1', async () => {
    app = await buildTestApp({ prisma: fakePrisma() });
    await api(app).get('/health').expect(404);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('GET /v1/health against real Postgres', () => {
  it('runs SELECT 1 on the database', async () => {
    const app = await buildTestApp();
    try {
      const res = await api(app).get('/v1/health').expect(200);
      expect(res.body).toMatchObject({ status: 'ok', db: 'ok' });
    } finally {
      await app.close();
    }
  });
});

import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  type INestApplication,
} from '@nestjs/common';
import { getLoggerToken } from 'nestjs-pino';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AllExceptionsFilter } from '../src/common/all-exceptions.filter.js';
import { zodDto } from '../src/common/zod-validation.pipe.js';
import { api, buildTestApp } from './helpers.js';

class PingDto extends zodDto(z.object({ name: z.string().min(1), count: z.coerce.number() })) {}

@Controller('test')
class TestController {
  @Get('boom')
  boom(): never {
    throw new Error('secret internal detail');
  }

  @Get('missing')
  missing(): never {
    throw new NotFoundException('Project not found');
  }

  @Post('ping')
  ping(@Body() body: PingDto) {
    return body;
  }
}

describe('global exception filter and zod pipe', () => {
  let app: INestApplication;
  const logger = { error: vi.fn(), warn: vi.fn(), setContext: vi.fn() };

  beforeEach(async () => {
    logger.error.mockClear();
    logger.warn.mockClear();
    app = await buildTestApp({
      prisma: {
        $queryRaw: vi.fn(),
        $disconnect: vi.fn().mockResolvedValue(undefined),
        appMeta: { findUnique: vi.fn() },
      },
      extraControllers: [TestController],
      configure: (builder) => {
        builder.overrideProvider(getLoggerToken(AllExceptionsFilter.name)).useValue(logger);
      },
    });
  });
  afterEach(async () => {
    await app.close();
  });

  it('turns an unknown error into a 500 without leaking it, and logs it with the stack', async () => {
    const res = await api(app).get('/v1/test/boom').expect(500);

    expect(res.body).toMatchObject({
      statusCode: 500,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    });
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
    expect(JSON.stringify(res.body)).not.toContain('secret internal detail');

    expect(logger.error).toHaveBeenCalledTimes(1);
    const [logged] = logger.error.mock.calls[0] as [{ err: Error; statusCode: number }];
    expect(logged.err).toBeInstanceOf(Error);
    expect(logged.err.stack).toContain('secret internal detail');
    expect(logged.statusCode).toBe(500);
  });

  it('passes HttpException status and message through, logged as a warning', async () => {
    const res = await api(app).get('/v1/test/missing').expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, message: 'Project not found' });
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('parses a valid body with the zod schema (coercion applied)', async () => {
    const res = await api(app).post('/v1/test/ping').send({ name: 'x', count: '3' }).expect(201);
    expect(res.body).toEqual({ name: 'x', count: 3 });
  });

  it('rejects an invalid body with 400 and the failing paths', async () => {
    const res = await api(app).post('/v1/test/ping').send({ name: '' }).expect(400);
    expect(res.body.message).toBe('Validation failed');
    expect((res.body as { issues: { path: string }[] }).issues.map((i) => i.path)).toEqual([
      'name',
      'count',
    ]);
  });
});

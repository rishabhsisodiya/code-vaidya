import type { Server } from 'node:http';
import { type INestApplication } from '@nestjs/common';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/bootstrap.js';
import type { ApiEnv } from '../src/config/env.js';
import { PRISMA } from '@codevaidya/db/nest';

export const testEnv: ApiEnv = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  DATABASE_URL: process.env.DATABASE_URL ?? 'postgresql://cv:cv@localhost:5433/code_vaidya',
  WORKSPACE_ID: '0193a1c4-7f3e-7c2a-9b1d-3f5e8a2c4d6e',
  GIT_COMMIT: 'abc1234',
  API_PORT: 0,
  API_HOST: '127.0.0.1',
};

export interface FakePrisma {
  $queryRaw: (...args: unknown[]) => Promise<unknown>;
  $disconnect: () => Promise<void>;
  appMeta: { findUnique: (...args: unknown[]) => Promise<unknown> };
}

/** supertest bound to the app's HTTP server (typed; getHttpServer() returns any). */
export function api(app: INestApplication) {
  return request(app.getHttpServer() as Server);
}

/** Builds the real app (same configureApp as main.ts) with an optional fake Prisma. */
export async function buildTestApp(
  opts: {
    prisma?: FakePrisma;
    configure?: (builder: ReturnType<typeof Test.createTestingModule>) => void;
    extraControllers?: (new (...args: never[]) => unknown)[];
  } = {},
): Promise<INestApplication> {
  const builder = Test.createTestingModule({
    imports: [AppModule.register(testEnv)],
    controllers: opts.extraControllers ?? [],
  });
  if (opts.prisma) builder.overrideProvider(PRISMA).useValue(opts.prisma);
  opts.configure?.(builder);
  const moduleRef = await builder.compile();
  const app = configureApp(
    moduleRef.createNestApplication<NestExpressApplication>({ bufferLogs: true }),
  );
  await app.init();
  return app;
}

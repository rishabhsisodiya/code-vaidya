import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { ZodValidationPipe } from './common/zod-validation.pipe.js';
import { API_ENV, type ApiEnv } from './config/env.js';
import { HealthModule } from './health/health.module.js';
import { loggerParams } from './logger.js';
import { PrismaModule } from '@codevaidya/db/nest';

@Module({})
export class AppModule {
  /** The env is validated in main.ts (or a test) and passed in, so the module never reads process.env. */
  static register(env: ApiEnv): DynamicModule {
    return {
      module: AppModule,
      global: true,
      imports: [
        LoggerModule.forRoot(loggerParams(env)),
        PrismaModule.forRoot(env.DATABASE_URL),
        HealthModule,
      ],
      providers: [
        { provide: API_ENV, useValue: env },
        { provide: APP_PIPE, useClass: ZodValidationPipe },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
      ],
      exports: [API_ENV],
    };
  }
}

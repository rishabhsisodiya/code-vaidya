import 'reflect-metadata';
import { loadEnvOrExit, registerProcessHandlers } from '@codevaidya/shared';
import { NestFactory } from '@nestjs/core';
import { Logger, PinoLogger } from 'nestjs-pino';
import { workerEnvSchema } from './config/env.js';
import { WorkerModule } from './worker.module.js';

const env = loadEnvOrExit(workerEnvSchema);
const app = await NestFactory.createApplicationContext(WorkerModule.register(env), {
  bufferLogs: true,
});
app.useLogger(app.get(Logger));
const logger = await app.resolve(PinoLogger);
logger.setContext('main');
registerProcessHandlers(logger);
app.enableShutdownHooks();
await app.init();

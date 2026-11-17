import { loadEnvOrExit, registerProcessHandlers } from '@codevaidya/shared';
import { PinoLogger } from 'nestjs-pino';
import { createApp } from './bootstrap.js';
import { apiEnvSchema } from './config/env.js';

const env = loadEnvOrExit(apiEnvSchema);
const app = await createApp(env);
const logger = await app.resolve(PinoLogger);
logger.setContext('main');
registerProcessHandlers(logger);

await app.listen(env.API_PORT, env.API_HOST);
logger.info({ host: env.API_HOST, port: env.API_PORT, commit: env.GIT_COMMIT }, 'api listening');

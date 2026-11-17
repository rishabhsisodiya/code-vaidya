import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { baseLoggerOptions, REQUEST_ID_HEADER } from '@codevaidya/shared';
import type { Params } from 'nestjs-pino';
import type { ApiEnv } from './config/env.js';

const REQUEST_ID_PATTERN = /^[\w.-]{1,128}$/;

/**
 * Rule L6: every request gets an ID. A well-formed incoming x-request-id is kept (so Nginx or
 * a caller can correlate); otherwise a new UUID is made. The ID is echoed in the response header.
 */
export function requestId(req: IncomingMessage, res: ServerResponse): string {
  const incoming = req.headers[REQUEST_ID_HEADER];
  const id =
    typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
  res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

export function loggerParams(env: ApiEnv): Params {
  return {
    pinoHttp: {
      ...baseLoggerOptions({
        service: 'api',
        level: env.LOG_LEVEL,
        pretty: env.NODE_ENV === 'development',
      }),
      genReqId: requestId,
      // Rule L7: never log bodies; only method, url and status.
      serializers: {
        req: (req: { id: string; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url,
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
      customLogLevel: (_req, res, err) =>
        err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
    },
  };
}

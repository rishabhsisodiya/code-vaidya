import type { Instrumentation } from 'next';

/** Rule L3: every server-side render or route error is logged with its stack and route. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { logger } = await import('./lib/logger');
  logger.error(
    {
      err,
      method: request.method,
      path: request.path,
      routePath: context.routePath,
      routeType: context.routeType,
    },
    'request error',
  );
};

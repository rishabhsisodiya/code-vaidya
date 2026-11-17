export interface FatalLogger {
  fatal(obj: { err: unknown }, msg: string): void;
}

/**
 * Rule L2: log unhandledRejection and uncaughtException with the full error, then exit
 * so PM2 restarts the process in a clean state. Returns a function that removes the handlers.
 */
export function registerProcessHandlers(
  logger: FatalLogger,
  exit: (code: number) => void = (code) => process.exit(code),
  proc: NodeJS.EventEmitter = process,
): () => void {
  const onRejection = (reason: unknown) => {
    logger.fatal({ err: reason }, 'unhandledRejection');
    exit(1);
  };
  const onException = (error: Error) => {
    logger.fatal({ err: error }, 'uncaughtException');
    exit(1);
  };
  proc.on('unhandledRejection', onRejection);
  proc.on('uncaughtException', onException);
  return () => {
    proc.off('unhandledRejection', onRejection);
    proc.off('uncaughtException', onException);
  };
}

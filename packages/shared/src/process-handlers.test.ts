import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { registerProcessHandlers } from './process-handlers.js';

describe('registerProcessHandlers (rule L2)', () => {
  it('logs an unhandled rejection with the error and exits 1', () => {
    const proc = new EventEmitter();
    const logger = { fatal: vi.fn() };
    const exit = vi.fn();
    registerProcessHandlers(logger, exit, proc);

    const reason = new Error('boom');
    proc.emit('unhandledRejection', reason);

    expect(logger.fatal).toHaveBeenCalledWith({ err: reason }, 'unhandledRejection');
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('logs an uncaught exception with the error and exits 1', () => {
    const proc = new EventEmitter();
    const logger = { fatal: vi.fn() };
    const exit = vi.fn();
    registerProcessHandlers(logger, exit, proc);

    const error = new Error('crash');
    proc.emit('uncaughtException', error);

    expect(logger.fatal).toHaveBeenCalledWith({ err: error }, 'uncaughtException');
    expect(exit).toHaveBeenCalledWith(1);
  });

  it('removes its handlers when disposed', () => {
    const proc = new EventEmitter();
    const dispose = registerProcessHandlers({ fatal: vi.fn() }, vi.fn(), proc);
    dispose();
    expect(proc.listenerCount('unhandledRejection')).toBe(0);
    expect(proc.listenerCount('uncaughtException')).toBe(0);
  });
});

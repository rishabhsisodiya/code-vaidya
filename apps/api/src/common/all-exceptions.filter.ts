import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
  requestId?: string;
  issues?: unknown;
}

/**
 * Rule L3: one place where every error ends up. 5xx errors are logged with the full stack;
 * 4xx are logged at warn without a stack. Internal details never reach the client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(@InjectPinoLogger(AllExceptionsFilter.name) private readonly logger: PinoLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<Request & { id?: string }>();
    const res = http.getResponse<Response>();
    const body = this.toBody(exception);
    if (req.id !== undefined) body.requestId = String(req.id);

    const context = { method: req.method, url: req.originalUrl, statusCode: body.statusCode };
    if (body.statusCode >= 500) {
      this.logger.error({ err: exception, ...context }, 'request failed');
    } else {
      this.logger.warn({ ...context, message: body.message }, 'request rejected');
    }

    if (!res.headersSent) res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ErrorBody {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const response = exception.getResponse();
      const details = typeof response === 'object' && response !== null ? response : {};
      const message =
        'message' in details && typeof details.message === 'string'
          ? details.message
          : exception.message;
      return {
        statusCode,
        error: HttpStatus[statusCode] ?? 'Error',
        message,
        ...('issues' in details ? { issues: details.issues } : {}),
      };
    }
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
    };
  }
}

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();
    const status = exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    if (!(exception instanceof HttpException)) {
      this.logger.error(
        `Unhandled error on ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const raw = exception instanceof HttpException ? exception.getResponse() : null;
    let message = 'Server error';
    if (typeof raw === 'string') {
      message = raw;
    } else if (raw && typeof raw === 'object' && 'message' in raw) {
      const value = (raw as { message: unknown }).message;
      message = Array.isArray(value) ? value.join(', ') : String(value);
    }

    response.status(status).json({ message });
  }
}

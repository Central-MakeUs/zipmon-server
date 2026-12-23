import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { toMessageString } from '../utils/to-message-string';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    /** `getStatus()` 는 number 라 HttpStatus 로 명시해야 아래 enum 비교가 타입 검사를 받는다. */
    const status: HttpStatus =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    /** 요청 본문은 로그에 남기지 않는다 — 로그인 요청의 ID 토큰이 그대로 쌓인다. */
    const detail =
      exception instanceof HttpException ? exception.getResponse() : exception;
    const logLine =
      `${request.method} ${request.url} → ${status} ` +
      `| ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`;

    /** 5xx 만 스택까지 붙이고 4xx 는 한 줄 warn. */
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        logLine,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(logLine);
    }

    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      const errorMessage =
        typeof exceptionResponse === 'string'
          ? exceptionResponse
          : toMessageString(
              (exceptionResponse as { message?: unknown }).message,
              'Error',
            );

      response.status(status).json({
        statusCode: status,
        message: errorMessage,
        data: {
          code: `HTTP_${status}`,
          message: errorMessage,
        },
      });
      return;
    }

    response.status(status).json({
      statusCode: status,
      message: 'Internal server error',
      data: {
        code: 'HTTP_500',
        message: 'Internal server error',
      },
    });
  }
}

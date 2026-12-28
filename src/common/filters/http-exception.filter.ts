import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErrorResponse } from '../const/response-envelope.const';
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
      const payload = exception.getResponse();
      const { code, message } = (
        typeof payload === 'string' ? { message: payload } : payload
      ) as { code?: string; message?: unknown };
      /** 이유별 `code` 는 도메인의 `*_MESSAGE` 가 정한다. 형식 오류나 없는 경로처럼 정한 것이 없으면 상태 이름을 쓴다. */
      const body: ErrorResponse = {
        code: code ?? HttpStatus[status],
        message: toMessageString(message, 'Error'),
      };

      response.status(status).json(body);
      return;
    }

    const body: ErrorResponse = {
      code: HttpStatus[status],
      message: 'Internal server error',
    };

    response.status(status).json(body);
  }
}

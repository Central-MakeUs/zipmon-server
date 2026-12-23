import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Response } from 'express';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  ResponseEnvelope,
  SUCCESS_MESSAGE,
} from '../const/response-envelope.const';

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ResponseEnvelope> {
    return next.handle().pipe(
      map((data: unknown) => {
        const response = context.switchToHttp().getResponse<Response>();

        return {
          statusCode: response.statusCode,
          message: SUCCESS_MESSAGE,
          /** undefined 면 JSON 에서 키가 빠진다. 앱은 `data` 가 항상 있다고 본다. */
          data: data ?? null,
        };
      }),
    );
  }
}

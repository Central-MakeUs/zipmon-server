import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequest } from '../const/auth-token.const';

/** `AccessTokenGuard` 가 붙은 라우트에서만 값이 있다. */
export const UserId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): number =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().userId,
);

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthTokenService } from '../auth-token.service';
import {
  AUTH_TOKEN_MESSAGE,
  AuthenticatedRequest,
} from '../const/auth-token.const';
import { extractBearerToken } from '../utils/extract-bearer-token';

/**
 * 토큰만 검증하고 DB 는 보지 않는다. 그래서 탈퇴한 계정의 액세스 토큰도 만료될 때까지(최대 1시간) 가드를 지난다 —
 * 데이터는 이미 지워져 있어 각 서비스의 존재 검사에서 404 가 된다.
 */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly authTokenService: AuthTokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedException(AUTH_TOKEN_MESSAGE.LOGIN_REQUIRED);
    }

    const userId = await this.authTokenService.findUserIdByAccessToken(token);
    if (userId === null) {
      throw new UnauthorizedException(AUTH_TOKEN_MESSAGE.LOGIN_REQUIRED);
    }

    request.userId = userId;

    return true;
  }
}

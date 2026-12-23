import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, errors, jwtVerify } from 'jose';
import { Provider } from 'src/users/const/providers.const';
import { AUTH_MESSAGE } from '../const/auth-message.const';
import { SOCIAL_PROVIDERS } from '../const/social-provider.const';
import { parseClientIds } from '../utils/parse-client-ids';

@Injectable()
export class SocialIdTokenService {
  private readonly logger = new Logger(SocialIdTokenService.name);

  /** 공개키를 캐시하고 모르는 키가 오면 다시 받는다. 요청마다 만들면 캐시가 없어진다. */
  private readonly jwks = {
    [Provider.GOOGLE]: createRemoteJWKSet(
      new URL(SOCIAL_PROVIDERS[Provider.GOOGLE].jwksUrl),
    ),
    [Provider.APPLE]: createRemoteJWKSet(
      new URL(SOCIAL_PROVIDERS[Provider.APPLE].jwksUrl),
    ),
  };

  constructor(private readonly configService: ConfigService) {}

  /** 검증한 토큰의 `sub`(그 소셜 서비스 안의 사용자 id)를 준다. */
  async getProviderUid(provider: Provider, idToken: string): Promise<string> {
    const { issuers, clientIdsEnv } = SOCIAL_PROVIDERS[provider];
    const audience = parseClientIds(
      this.configService.get<string>(clientIdsEnv),
    );
    /** 서버 설정이 빠진 것이라 사용자 잘못(401)으로 보이지 않게 500 으로 낸다. */
    if (audience.length === 0) {
      throw new Error(`${clientIdsEnv} 가 비어 있습니다.`);
    }

    try {
      const { payload } = await jwtVerify(idToken, this.jwks[provider], {
        algorithms: ['RS256'],
        issuer: issuers,
        audience,
        requiredClaims: ['sub', 'exp'],
      });

      return payload.sub as string;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(`${provider} ID 토큰 검증 실패: ${reason}`);

      /** 공개키를 못 받은 것은 토큰 잘못이 아니다. jose 는 이때 타임아웃·일반 에러나 네트워크 에러를 던진다. */
      if (
        !(error instanceof errors.JOSEError) ||
        error instanceof errors.JWKSTimeout ||
        error.code === 'ERR_JOSE_GENERIC'
      ) {
        throw new ServiceUnavailableException(
          AUTH_MESSAGE.SOCIAL_PROVIDER_UNAVAILABLE,
        );
      }
      throw new UnauthorizedException(AUTH_MESSAGE.SOCIAL_LOGIN_FAILED);
    }
  }
}

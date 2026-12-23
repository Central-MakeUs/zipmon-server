import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { jwtVerify, SignJWT } from 'jose';
import {
  ACCESS_TOKEN_ALGORITHM,
  ACCESS_TOKEN_ISSUER,
  ACCESS_TOKEN_SECRET_MIN_LENGTH,
  ACCESS_TOKEN_TTL_SEC,
} from './const/auth-token.const';

@Injectable()
export class AuthTokenService {
  private readonly secret: Uint8Array;

  constructor(configService: ConfigService) {
    const secret = new TextEncoder().encode(
      configService.get<string>('JWT_ACCESS_SECRET') ?? '',
    );
    /** 비었거나 짧은 키로 뜨면 누구나 토큰을 만들 수 있으므로 부팅을 멈춘다. */
    if (secret.length < ACCESS_TOKEN_SECRET_MIN_LENGTH) {
      throw new Error(
        `JWT_ACCESS_SECRET 은 ${ACCESS_TOKEN_SECRET_MIN_LENGTH}바이트 이상이어야 합니다.`,
      );
    }

    this.secret = secret;
  }

  async issueAccessToken(userId: number): Promise<string> {
    return new SignJWT()
      .setProtectedHeader({ alg: ACCESS_TOKEN_ALGORITHM })
      .setIssuer(ACCESS_TOKEN_ISSUER)
      .setSubject(String(userId))
      .setIssuedAt()
      .setExpirationTime(`${ACCESS_TOKEN_TTL_SEC}s`)
      .sign(this.secret);
  }

  /** 서명·만료가 틀리면 null 이다. 401 로 바꾸는 일은 가드가 한다. */
  async findUserIdByAccessToken(token: string): Promise<number | null> {
    try {
      const { payload } = await jwtVerify(token, this.secret, {
        algorithms: [ACCESS_TOKEN_ALGORITHM],
        issuer: ACCESS_TOKEN_ISSUER,
        requiredClaims: ['sub', 'exp'],
      });
      const userId = Number(payload.sub);

      return Number.isInteger(userId) ? userId : null;
    } catch {
      return null;
    }
  }
}

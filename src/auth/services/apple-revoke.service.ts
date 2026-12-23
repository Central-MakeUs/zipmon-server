import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { decodeJwt, importPKCS8, SignJWT } from 'jose';
import {
  APPLE_AUDIENCE,
  APPLE_CLIENT_SECRET_TTL,
  APPLE_REQUEST_TIMEOUT_MS,
  APPLE_REVOKE_URL,
  APPLE_TOKEN_URL,
  AppleTokenResponse,
} from '../const/apple.const';
import { parseClientIds } from '../utils/parse-client-ids';

/** 탈퇴할 때 애플과의 연결을 끊는다. 실패하면 Error 를 던지고, 탈퇴를 계속할지는 호출자가 정한다. */
@Injectable()
export class AppleRevokeService {
  constructor(private readonly configService: ConfigService) {}

  async revoke(authorizationCode: string, providerUid: string): Promise<void> {
    /** 코드를 받은 클라이언트와 같아야 한다. 앱에서만 탈퇴하므로 목록의 첫 값(앱 번들 ID)을 쓴다. */
    const [clientId] = parseClientIds(
      this.configService.get<string>('APPLE_CLIENT_IDS'),
    );
    const clientSecret = await this.createClientSecret(clientId);

    const tokenResponse = await this.post(APPLE_TOKEN_URL, {
      client_id: clientId,
      client_secret: clientSecret,
      code: authorizationCode,
      grant_type: 'authorization_code',
    });
    const token = (await tokenResponse.json()) as AppleTokenResponse;

    /** 애플에게서 직접 받은 토큰이라 서명은 다시 보지 않는다. 다른 애플 계정의 연결을 끊지 않게 주인만 확인한다. */
    if (decodeJwt(token.id_token).sub !== providerUid) {
      throw new Error('탈퇴하는 계정과 다른 애플 계정의 인증 코드입니다.');
    }

    await this.post(APPLE_REVOKE_URL, {
      client_id: clientId,
      client_secret: clientSecret,
      token: token.refresh_token,
      token_type_hint: 'refresh_token',
    });
  }

  private async createClientSecret(clientId: string): Promise<string> {
    /** 환경변수 한 줄에 넣느라 줄바꿈을 `\n` 두 글자로 적은 키도 받는다. */
    const privateKey = this.configService
      .getOrThrow<string>('APPLE_PRIVATE_KEY')
      .replace(/\\n/g, '\n');
    const key = await importPKCS8(privateKey, 'ES256');

    return new SignJWT()
      .setProtectedHeader({
        alg: 'ES256',
        kid: this.configService.getOrThrow<string>('APPLE_KEY_ID'),
      })
      .setIssuer(this.configService.getOrThrow<string>('APPLE_TEAM_ID'))
      .setIssuedAt()
      .setExpirationTime(APPLE_CLIENT_SECRET_TTL)
      .setAudience(APPLE_AUDIENCE)
      .setSubject(clientId)
      .sign(key);
  }

  private async post(
    url: string,
    params: Record<string, string>,
  ): Promise<Response> {
    const response = await fetch(url, {
      method: 'POST',
      body: new URLSearchParams(params),
      signal: AbortSignal.timeout(APPLE_REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`${url} → ${response.status} ${body}`);
    }

    return response;
  }
}

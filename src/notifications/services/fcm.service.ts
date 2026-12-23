import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { importPKCS8, SignJWT } from 'jose';
import {
  FCM_REQUEST_TIMEOUT_MS,
  FCM_SCOPE,
  FCM_TOKEN_REFRESH_MARGIN_MS,
  GOOGLE_TOKEN_URL,
  PushMessage,
  PushResult,
} from '../const/fcm.const';

/** FCM HTTP v1. 서비스 계정 키로 구글 액세스 토큰을 받아 보낸다. */
@Injectable()
export class FcmService {
  private readonly logger = new Logger(FcmService.name);
  private cachedToken: { value: string; expiresAt: number } | null = null;

  constructor(private readonly configService: ConfigService) {}

  isConfigured(): boolean {
    return ['FCM_PROJECT_ID', 'FCM_CLIENT_EMAIL', 'FCM_PRIVATE_KEY'].every(
      (key) => !!this.configService.get<string>(key),
    );
  }

  /** 한 기기의 실패가 다른 기기의 발송을 막지 않게 던지지 않고 결과로 알려 준다. */
  async send(pushToken: string, message: PushMessage): Promise<PushResult> {
    try {
      const accessToken = await this.getAccessToken();
      const projectId = this.configService.getOrThrow<string>('FCM_PROJECT_ID');
      const response = await fetch(
        `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token: pushToken,
              notification: { title: message.title, body: message.body },
              data: message.data,
            },
          }),
          signal: AbortSignal.timeout(FCM_REQUEST_TIMEOUT_MS),
        },
      );
      if (response.ok) return PushResult.SENT;

      const body = await response.text();
      if (response.status === 404 && body.includes('UNREGISTERED')) {
        return PushResult.UNREGISTERED;
      }
      throw new Error(`${response.status} ${body}`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.error(`FCM 발송 실패: ${reason}`);

      return PushResult.FAILED;
    }
  }

  private async getAccessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) {
      return this.cachedToken.value;
    }

    const privateKey = this.configService
      .getOrThrow<string>('FCM_PRIVATE_KEY')
      .replace(/\\n/g, '\n');
    const key = await importPKCS8(privateKey, 'RS256');
    const assertion = await new SignJWT({ scope: FCM_SCOPE })
      .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
      .setIssuer(this.configService.getOrThrow<string>('FCM_CLIENT_EMAIL'))
      .setAudience(GOOGLE_TOKEN_URL)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(key);

    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
      signal: AbortSignal.timeout(FCM_REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`구글 토큰 발급 실패 ${response.status}`);
    }

    const token = (await response.json()) as {
      access_token: string;
      expires_in: number;
    };
    this.cachedToken = {
      value: token.access_token,
      expiresAt:
        Date.now() + token.expires_in * 1000 - FCM_TOKEN_REFRESH_MARGIN_MS,
    };

    return token.access_token;
  }
}

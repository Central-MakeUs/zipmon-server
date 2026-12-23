export const APPLE_AUDIENCE = 'https://appleid.apple.com';
export const APPLE_TOKEN_URL = 'https://appleid.apple.com/auth/token';
export const APPLE_REVOKE_URL = 'https://appleid.apple.com/auth/revoke';

/** 요청 직전에 만들어 바로 쓰므로 짧게 둔다. 애플의 상한은 6개월이다. */
export const APPLE_CLIENT_SECRET_TTL = '5m';

export const APPLE_REQUEST_TIMEOUT_MS = 5000;

/** `/auth/token` 응답 중 쓰는 것. */
export interface AppleTokenResponse {
  refresh_token: string;
  id_token: string;
}

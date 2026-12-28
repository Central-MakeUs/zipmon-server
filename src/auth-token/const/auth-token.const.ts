import { Request } from 'express';

/** 액세스 토큰은 1시간 동안 쓴다(`docs/api/README.md` 정한 것 1). */
export const ACCESS_TOKEN_TTL_SEC = 60 * 60;

export const ACCESS_TOKEN_ALGORITHM = 'HS256';
export const ACCESS_TOKEN_ISSUER = 'zip-mon';

/** HS256 은 해시 길이(32바이트)보다 짧은 키를 쓰면 안 된다(RFC 7518 3.2). */
export const ACCESS_TOKEN_SECRET_MIN_LENGTH = 32;

export const AUTH_TOKEN_MESSAGE = {
  LOGIN_REQUIRED: {
    code: 'LOGIN_REQUIRED',
    message: '로그인이 필요합니다.',
  },
};

/** `AccessTokenGuard` 를 지난 요청. */
export interface AuthenticatedRequest extends Request {
  userId: number;
}

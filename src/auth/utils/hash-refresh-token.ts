import { createHash } from 'crypto';

/** DB 에는 원문 대신 이 값(SHA-256 16진수 64자)만 둔다. */
export function hashRefreshToken(refreshToken: string): string {
  return createHash('sha256').update(refreshToken).digest('hex');
}

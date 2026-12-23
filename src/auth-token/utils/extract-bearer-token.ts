/** `Authorization: Bearer <토큰>` 에서 토큰만 꺼낸다. 모양이 다르면 null. */
export function extractBearerToken(header: string | undefined): string | null {
  const [scheme, token, ...rest] = (header ?? '').split(' ');
  if (scheme.toLowerCase() !== 'bearer' || !token || rest.length > 0) {
    return null;
  }

  return token;
}

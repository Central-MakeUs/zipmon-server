/**
 * 에러 `message` 를 항상 문자열로 만든다. ValidationPipe 는 문구를 배열로 주는데,
 * 앱이 `message` 를 문자열로 디코딩하므로 배열이 나가면 사유를 통째로 버린다.
 */
export function toMessageString(message: unknown, fallback: string): string {
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.map(String).join(', ');

  return fallback;
}

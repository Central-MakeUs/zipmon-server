/** 콤마로 구분한 클라이언트 ID 목록. */
export function parseClientIds(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((clientId) => clientId.trim())
    .filter((clientId) => clientId.length > 0);
}

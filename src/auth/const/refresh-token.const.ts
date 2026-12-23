/** 재발급 토큰은 60일 동안 쓴다(`docs/api/README.md` 정한 것 1). */
export const REFRESH_TOKEN_TTL_MS = 60 * 24 * 60 * 60 * 1000;

export const REFRESH_TOKEN_BYTES = 32;

/** 만료된 행을 하루 한 번 지운다. 사용자 시간대와 무관해서 UTC 로 돈다. */
export const REFRESH_TOKEN_CLEANUP_CRON = '0 19 * * *';

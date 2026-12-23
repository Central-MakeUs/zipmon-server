import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

/**
 * `CORS_ORIGINS`(콤마 구분)에 적힌 출처만 허용한다. 웹뷰 안의 웹과 브라우저 웹이 API 와 다른 출처에서 뜨면 필요하다.
 * 비어 있으면 CORS 헤더를 내보내지 않는다 — `*` 로 열지 않는다.
 */
export function resolveCorsOptions(): CorsOptions {
  const origins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return { origin: origins.length > 0 ? origins : false };
}

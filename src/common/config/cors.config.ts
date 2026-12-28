import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

/** 모든 출처를 허용한다. 인증이 쿠키가 아니라 `Authorization` 헤더라서 `credentials`는 켜지 않는다. */
export function resolveCorsOptions(): CorsOptions {
  return { origin: '*' };
}

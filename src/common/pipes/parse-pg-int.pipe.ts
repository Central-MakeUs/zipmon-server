import { ArgumentMetadata, Injectable, ParseIntPipe } from '@nestjs/common';
import { PG_INT_MAX, PG_INT_MIN } from '../const/pg-int.const';

/**
 * 경로·쿼리의 정수 id. `ParseIntPipe` 에 PostgreSQL `integer` 범위 검사만 더한다.
 *
 * `ParseIntPipe` 는 `/chores/3000000000` 을 통과시키고, 그 값이 쿼리에 들어가면
 * PostgreSQL 이 범위 오류를 내 500 이 된다. 범위 밖이면 숫자가 아닌 값과 같은 400 으로 막는다.
 */
@Injectable()
export class ParsePgIntPipe extends ParseIntPipe {
  async transform(value: string, metadata: ArgumentMetadata): Promise<number> {
    const parsed = await super.transform(value, metadata);
    if (parsed < PG_INT_MIN || parsed > PG_INT_MAX) {
      throw this.exceptionFactory(
        'Validation failed (numeric string is expected)',
      );
    }

    return parsed;
  }
}

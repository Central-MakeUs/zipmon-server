import { DefaultNamingStrategy, NamingStrategyInterface } from 'typeorm';
import { snakeCase } from 'typeorm/util/StringUtils';

/**
 * 엔티티 속성은 camelCase, DB 컬럼은 snake_case(DB 명세 표기)로 맞춘다.
 * 앱 연결(`app.module.ts`)과 마이그레이션 연결(`data-source.ts`)이 **둘 다** 써야 한다 —
 * 한쪽만 빠지면 generate 가 모든 컬럼을 rename 하는 마이그레이션을 만든다.
 */
export class SnakeNamingStrategy
  extends DefaultNamingStrategy
  implements NamingStrategyInterface
{
  columnName(
    propertyName: string,
    customName: string | undefined,
    embeddedPrefixes: string[],
  ): string {
    const prefix = snakeCase(embeddedPrefixes.concat('').join('_'));

    return prefix + (customName ?? snakeCase(propertyName));
  }

  joinColumnName(relationName: string, referencedColumnName: string): string {
    return snakeCase(`${relationName}_${referencedColumnName}`);
  }
}

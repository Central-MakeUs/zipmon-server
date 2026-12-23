import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { getMetadataArgsStorage } from 'typeorm';
import { APP_ENTITIES } from '../app.module';

/**
 * **`@Entity()` 를 붙였는데 `app.module.ts` 목록에 안 넣으면 조용히 샌다.**
 *
 * `autoLoadEntities` 를 쓰지 않으므로 `forFeature` 등록만으로는 부족하다. 빠지면
 * TypeORM 메타데이터가 없어 런타임에 `EntityMetadataNotFoundError` 가 난다.
 * 유닛 테스트로는 안 잡히는 종류라 여기서 전수로 붙든다.
 */

/**
 * 훑을 뿌리는 `src/` 다. **이 파일이 `src/spec/` 에 있으므로 한 단계 올라간다** —
 * 위치가 바뀌면 탐색이 0건이 되고 위 검사가 통째로 무의미해진다. 아래
 * "탐색이 비면" 테스트가 그 경우를 잡는다.
 */
const SRC = join(__dirname, '..');

/** `@Entity(` 가 들어 있는 소스 파일을 전부 찾는다 — 파일명 규칙에 기대지 않는다. */
function findEntitySources(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      findEntitySources(path, found);
      continue;
    }
    if (!name.endsWith('.ts') || name.endsWith('.spec.ts')) continue;
    if (readFileSync(path, 'utf8').includes('@Entity(')) found.push(path);
  }
  return found;
}

describe('app.module 엔티티 등록 — 하나라도 빠지면 런타임에 샌다', () => {
  it('@Entity() 를 선언한 클래스는 전부 app.module 목록에 있다', () => {
    const sources = findEntitySources(SRC);
    /** 데코레이터가 실행되어야 메타데이터에 등록된다. 경로가 런타임에 정해져 정적 import 로는 안 된다. */
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    for (const path of sources) require(path);

    const declared = getMetadataArgsStorage()
      .tables.map((table) => table.target)
      .filter(
        (target): target is new (...args: never[]) => unknown =>
          typeof target === 'function',
      );

    /** 이름이 아니라 클래스 자체로 대조한다 — 소스 텍스트를 훑으면 import 줄만 남아 있어도 통과한다. */
    const registered = new Set<unknown>(APP_ENTITIES);
    const missing = [...new Set(declared)]
      .filter((target) => !registered.has(target))
      .map((target) => target.name)
      .sort();

    expect(missing).toEqual([]);
  });

  it('엔티티 소스를 실제로 찾았다 — 탐색이 비면 위 검사가 무의미하다', () => {
    expect(findEntitySources(SRC).length).toBeGreaterThanOrEqual(16);
  });
});

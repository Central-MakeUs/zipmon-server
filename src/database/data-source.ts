import { join } from 'path';
import { DataSource } from 'typeorm';
import { APP_ENTITIES } from '../app.module';
import { SnakeNamingStrategy } from './snake-naming.strategy';

/**
 * 마이그레이션 전용 연결. 앱 연결(`app.module.ts` 의 `TypeOrmModule.forRootAsync`)과 **엔티티 목록·네이밍 전략은 같고**
 * (`APP_ENTITIES` — 두 벌이면 빠진다) **타임아웃은 다르다.**
 *
 * - `statement_timeout: 0` — 앱의 15초 안에 큰 테이블 DDL·백필이 끝나지 않는다.
 * - `lock_timeout: 5000` — 테이블 잠금을 기다리는 `ALTER` 가 줄을 서면 그 뒤로 앱 쿼리가 전부 막히므로
 *   잠금을 못 얻으면 빨리 실패한다.
 *
 * 연결 분기(`DATABASE_URL` / `DB_HOST`…)는 `app.module.ts` 를 그대로 옮겨 적었다 — 한쪽을 고치면 같이 고친다.
 *
 * 파일은 빌드 결과(`dist`)에선 `.js`, ts-node(generate)에선 `.ts` 다. `.d.ts` 를 마이그레이션으로 읽지 않게 확장자를 고른다.
 */
const extension = __filename.endsWith('.ts') ? 'ts' : 'js';

const baseOptions = {
  type: 'postgres' as const,
  entities: APP_ENTITIES,
  namingStrategy: new SnakeNamingStrategy(),
  migrations: [join(__dirname, 'migrations', `*.${extension}`)],
  migrationsTransactionMode: 'each' as const,
  synchronize: false,
  logging: process.env.DB_LOGGING === 'true',
  extra: {
    max: 2,
    statement_timeout: 0,
    lock_timeout: 5000,
  },
};

const databaseUrl = process.env.DATABASE_URL;

export default new DataSource(
  databaseUrl
    ? {
        ...baseOptions,
        url: databaseUrl,
        ssl: { rejectUnauthorized: false },
      }
    : {
        ...baseOptions,
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        username: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_DATABASE,
      },
);

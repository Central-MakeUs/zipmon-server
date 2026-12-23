import { Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

/**
 * `pg_advisory_lock` 의 키. 값 자체는 의미가 없고 **이 저장소의 마이그레이션 실행끼리만** 같으면 된다.
 * 서버 여러 대가 동시에 돌거나 수동 실행이 겹쳐도 한 번에 하나만 돈다.
 */
const MIGRATION_LOCK_KEY = 905_120_001;

/**
 * 잠금을 잡고 아직 안 돈 마이그레이션을 전부 돌린다. 잠금은 세션 단위라 **연결 하나를 끝까지 쥐고** 그 연결로 풀어야 한다.
 * 실패해도 잠금은 반드시 풀고 에러는 그대로 올린다 — 호출부가 exit 1 로 배포를 멈춘다.
 */
export async function runMigrationsWithLock(
  dataSource: DataSource,
  logger: Logger,
): Promise<string[]> {
  const lockRunner = dataSource.createQueryRunner();
  await lockRunner.connect();

  try {
    await lockRunner.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_KEY]);

    const executed = await dataSource.runMigrations();
    if (executed.length === 0) {
      logger.log('실행할 마이그레이션 없음');
    } else {
      for (const migration of executed) {
        logger.log(`실행함: ${migration.name}`);
      }
    }

    return executed.map((migration) => migration.name);
  } finally {
    await lockRunner.query('SELECT pg_advisory_unlock($1)', [
      MIGRATION_LOCK_KEY,
    ]);
    await lockRunner.release();
  }
}

/** 배포 전 단계가 `node dist/database/run-migrations.js` 로 부른다. */
async function main(): Promise<void> {
  const logger = new Logger('Migration');

  try {
    const { default: dataSource } = await import('./data-source');
    await dataSource.initialize();

    try {
      await runMigrationsWithLock(dataSource, logger);
    } finally {
      await dataSource.destroy();
    }
  } catch (error) {
    logger.error(
      `마이그레이션 실패: ${error instanceof Error ? error.message : String(error)}`,
      error instanceof Error ? error.stack : undefined,
    );
    process.exit(1);
  }
}

if (require.main === module) {
  void main();
}

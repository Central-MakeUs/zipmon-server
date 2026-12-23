import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from 'src/app.module';
import { configureApp } from 'src/common/config/app.config';
import migrationDataSource from 'src/database/data-source';
import { runMigrationsWithLock } from 'src/database/run-migrations';
import { runSeed } from 'src/database/run-seed';
import { App } from 'supertest/types';

/** 빈 DB 에 실제 마이그레이션과 시드를 돌리고 실제 서버와 같은 설정으로 앱을 띄운다. */
export async function createE2eApp(): Promise<INestApplication<App>> {
  Logger.overrideLogger(false);

  await migrationDataSource.initialize();
  await migrationDataSource.dropDatabase();
  await runMigrationsWithLock(migrationDataSource, new Logger());
  await runSeed(migrationDataSource);
  await migrationDataSource.destroy();

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();

  return app;
}

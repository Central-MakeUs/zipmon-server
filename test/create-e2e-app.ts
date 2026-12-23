import { INestApplication, Logger } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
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

  /** 테스트가 시계를 돌리는 동안 크론이 끼어들지 않게 멈춘다. 크론이 부르는 서비스는 테스트가 직접 부른다. */
  for (const job of app.get(SchedulerRegistry).getCronJobs().values()) {
    await job.stop();
  }

  return app;
}

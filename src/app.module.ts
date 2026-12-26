import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { RefreshTokenModel } from './auth/entities/refresh-token.entity';
import { BossesModule } from './bosses/bosses.module';
import { WeeklyBossModel } from './bosses/entities/weekly-boss.entity';
import { ChoresModule } from './chores/chores.module';
import { ChoreRecordModel } from './chores/entities/chore-record.entity';
import { ChoreTemplateModel } from './chores/entities/chore-template.entity';
import { UserChoreModel } from './chores/entities/user-chore.entity';
import { DeepCleaningsModule } from './deep-cleanings/deep-cleanings.module';
import { DeepCleaningModel } from './deep-cleanings/entities/deep-cleaning.entity';
import { SnakeNamingStrategy } from './database/snake-naming.strategy';
import { PushLogModel } from './notifications/entities/push-log.entity';
import { UserDeviceModel } from './notifications/entities/user-device.entity';
import { NotificationsModule } from './notifications/notifications.module';
import { RecordsModule } from './records/records.module';
import { RemindersModule } from './reminders/reminders.module';
import { RewardItemModel } from './rewards/entities/reward-item.entity';
import { UserRewardModel } from './rewards/entities/user-reward.entity';
import { RewardsModule } from './rewards/rewards.module';
import { FurnitureModel } from './sections/entities/furniture.entity';
import { MonsterTypeModel } from './sections/entities/monster-type.entity';
import { SectionModel } from './sections/entities/section.entity';
import { UserSectionModel } from './sections/entities/user-section.entity';
import { ZoneModel } from './sections/entities/zone.entity';
import { SectionsModule } from './sections/sections.module';
import { UserModel } from './users/entities/users.entity';
import { UsersModule } from './users/users.module';

/**
 * TypeORM 에 등록하는 엔티티 **전부**. `autoLoadEntities` 를 쓰지 않으므로
 * `forFeature` 등록만으로는 부족하다 — 이 배열에 없으면 메타데이터가 없어
 * 런타임에 `EntityMetadataNotFoundError` 가 난다.
 *
 * 팩토리 안 지역 변수로 두지 않고 밖으로 뺀 것은 마이그레이션 연결(`database/data-source.ts`)이
 * 같은 목록을 쓰고, `app.module.entities.spec.ts` 가 전수로 대조하기 때문이다.
 */
export const APP_ENTITIES = [
  UserModel,
  RefreshTokenModel,
  UserDeviceModel,
  PushLogModel,
  SectionModel,
  MonsterTypeModel,
  ZoneModel,
  FurnitureModel,
  UserSectionModel,
  ChoreTemplateModel,
  UserChoreModel,
  ChoreRecordModel,
  DeepCleaningModel,
  WeeklyBossModel,
  RewardItemModel,
  UserRewardModel,
];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.NODE_ENV || 'local'}`, '.env'],
    }),
    /**
     * 레이트리밋 — 전역 가드는 두지 않고 남용 표면(로그인 등)에만
     * `@UseGuards(ClientIpThrottlerGuard)` + `@Throttle`. forRoot 는 스토리지·옵션만 전역 제공한다.
     */
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 60 }]),
    /**
     * 스케줄러 배선은 여기 하나뿐이다. forRoot() 가 전역이라 각 도메인의 @Cron 이
     * 전부 이것에 얹혀 돈다 — 지우면 크론이 아무 로그 없이 조용히 멈춘다.
     */
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');

        const baseConfig = {
          type: 'postgres' as const,
          entities: APP_ENTITIES,
          /** 마이그레이션 연결(`database/data-source.ts`)과 같아야 한다. */
          namingStrategy: new SnakeNamingStrategy(),
          synchronize: configService.get<string>('DB_SYNCHRONIZE') === 'true',
          logging: configService.get<string>('DB_LOGGING') === 'true',
          /**
           * 커넥션 풀/타임아웃 (node-postgres). 기본값(max:10, 무한 대기)은 풀이 고갈되면
           * 요청이 끝없이 매달린다. 커넥션 확보·쿼리·락 대기가 길어지면 빠르게 실패하게 한다.
           */
          extra: {
            max: Number(configService.get<string>('DB_POOL_MAX') ?? '20'),
            connectionTimeoutMillis: 5000,
            statement_timeout: 15000,
            lock_timeout: 5000,
            idleTimeoutMillis: 30000,
          },
        };

        if (databaseUrl) {
          return {
            ...baseConfig,
            url: databaseUrl,
            ssl: {
              rejectUnauthorized: false,
            },
          };
        }

        return {
          ...baseConfig,
          host: configService.get<string>('DB_HOST'),
          port: configService.get<number>('DB_PORT'),
          username: configService.get<string>('DB_USERNAME'),
          password: configService.get<string>('DB_PASSWORD'),
          database: configService.get<string>('DB_DATABASE'),
        };
      },
      inject: [ConfigService],
    }),
    UsersModule,
    AuthModule,
    NotificationsModule,
    SectionsModule,
    ChoresModule,
    RewardsModule,
    BossesModule,
    RecordsModule,
    DeepCleaningsModule,
    RemindersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

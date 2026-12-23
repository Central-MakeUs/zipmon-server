import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthTokenModule } from 'src/auth-token/auth-token.module';
import { ChoresModule } from 'src/chores/chores.module';
import { RewardsModule } from 'src/rewards/rewards.module';
import { UsersModule } from 'src/users/users.module';
import { BossesController } from './bosses.controller';
import { BossesService } from './bosses.service';
import { WeeklyBossModel } from './entities/weekly-boss.entity';
import { WeeklyBossesRepository } from './repositories/weekly-bosses.repository';
import { WeeklySummariesController } from './weekly-summaries.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([WeeklyBossModel]),
    AuthTokenModule,
    ChoresModule,
    RewardsModule,
    UsersModule,
  ],
  exports: [BossesService],
  controllers: [BossesController, WeeklySummariesController],
  providers: [BossesService, WeeklyBossesRepository],
})
export class BossesModule {}

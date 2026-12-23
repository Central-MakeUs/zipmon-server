import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WeeklyBossModel } from './entities/weekly-boss.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WeeklyBossModel])],
})
export class BossesModule {}

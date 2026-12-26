import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthTokenModule } from 'src/auth-token/auth-token.module';
import { BossesModule } from 'src/bosses/bosses.module';
import { ChoresModule } from 'src/chores/chores.module';
import { RecordsModule } from 'src/records/records.module';
import { RewardsModule } from 'src/rewards/rewards.module';
import { UsersModule } from 'src/users/users.module';
import { DeepCleaningsController } from './deep-cleanings.controller';
import { DeepCleaningsService } from './deep-cleanings.service';
import { DeepCleaningModel } from './entities/deep-cleaning.entity';
import { DeepCleaningsRepository } from './repositories/deep-cleanings.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([DeepCleaningModel]),
    AuthTokenModule,
    BossesModule,
    ChoresModule,
    RecordsModule,
    RewardsModule,
    UsersModule,
  ],
  controllers: [DeepCleaningsController],
  providers: [DeepCleaningsService, DeepCleaningsRepository],
})
export class DeepCleaningsModule {}

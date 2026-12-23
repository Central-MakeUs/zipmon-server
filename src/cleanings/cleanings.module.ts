import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthTokenModule } from 'src/auth-token/auth-token.module';
import { BossesModule } from 'src/bosses/bosses.module';
import { ChoresModule } from 'src/chores/chores.module';
import { RecordsModule } from 'src/records/records.module';
import { RewardsModule } from 'src/rewards/rewards.module';
import { UsersModule } from 'src/users/users.module';
import { CleaningsController } from './cleanings.controller';
import { CleaningsService } from './cleanings.service';
import { CleaningEventModel } from './entities/cleaning-event.entity';
import { CleaningEventsRepository } from './repositories/cleaning-events.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([CleaningEventModel]),
    AuthTokenModule,
    BossesModule,
    ChoresModule,
    RecordsModule,
    RewardsModule,
    UsersModule,
  ],
  controllers: [CleaningsController],
  providers: [CleaningsService, CleaningEventsRepository],
})
export class CleaningsModule {}

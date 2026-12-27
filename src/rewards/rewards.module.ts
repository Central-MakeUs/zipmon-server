import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthTokenModule } from 'src/auth-token/auth-token.module';
import { ChoresModule } from 'src/chores/chores.module';
import { UsersModule } from 'src/users/users.module';
import { RewardItemModel } from './entities/reward-item.entity';
import { UserRewardModel } from './entities/user-reward.entity';
import { RewardsRepository } from './repositories/rewards.repository';
import { RewardItemsController } from './reward-items.controller';
import { RewardsController } from './rewards.controller';
import { RewardsService } from './rewards.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([RewardItemModel, UserRewardModel]),
    AuthTokenModule,
    ChoresModule,
    UsersModule,
  ],
  exports: [RewardsService],
  controllers: [RewardItemsController, RewardsController],
  providers: [RewardsService, RewardsRepository],
})
export class RewardsModule {}

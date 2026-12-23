import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RewardItemModel } from './entities/reward-item.entity';
import { UserRewardModel } from './entities/user-reward.entity';

@Module({
  imports: [TypeOrmModule.forFeature([RewardItemModel, UserRewardModel])],
})
export class RewardsModule {}

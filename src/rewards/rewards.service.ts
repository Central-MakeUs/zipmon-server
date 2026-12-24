import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { RewardKind } from './const/reward-kind.const';
import { GetRewardItemsResponseDto } from './dto/response/get-reward-items-response.dto';
import { GetRewardsResponseDto } from './dto/response/get-rewards-response.dto';
import { RewardItemModel } from './entities/reward-item.entity';
import { UserRewardModel } from './entities/user-reward.entity';
import { RewardsRepository } from './repositories/rewards.repository';

@Injectable()
export class RewardsService {
  constructor(private readonly rewardsRepository: RewardsRepository) {}

  async findRewardItems(): Promise<GetRewardItemsResponseDto> {
    const rewardItems = await this.rewardsRepository.findRewardItems();

    return { rewardItems };
  }

  async findRewards(userId: number): Promise<GetRewardsResponseDto> {
    const rewards = await this.rewardsRepository.findSummaryByUserId(userId);

    return { rewards };
  }

  async findEarnedReward(
    userId: number,
    kind: RewardKind,
    earnedPeriod: string,
    manager?: EntityManager,
  ): Promise<UserRewardModel | null> {
    return this.rewardsRepository.findByKindAndPeriod(
      userId,
      kind,
      earnedPeriod,
      manager,
    );
  }

  /** 그 기간에 이미 받았으면 아무것도 하지 않는다. */
  async grantReward(
    manager: EntityManager,
    userId: number,
    kind: RewardKind,
    earnedPeriod: string,
    earnedAt: Date,
  ): Promise<void> {
    const item = await manager.findOneByOrFail(RewardItemModel, { kind });

    await manager
      .createQueryBuilder()
      .insert()
      .into(UserRewardModel)
      .values({ userId, rewardCode: item.code, earnedPeriod, earnedAt })
      .orIgnore()
      .execute();
  }

  async revokeReward(
    manager: EntityManager,
    userId: number,
    kind: RewardKind,
    earnedPeriod: string,
  ): Promise<void> {
    const earned = await this.findEarnedReward(
      userId,
      kind,
      earnedPeriod,
      manager,
    );
    if (!earned) return;

    await manager.delete(UserRewardModel, { id: earned.id });
  }
}

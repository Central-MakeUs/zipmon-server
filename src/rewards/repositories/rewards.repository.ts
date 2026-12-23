import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { RewardKind } from '../const/reward-kind.const';
import { EarnedRewardResponseDto } from '../dto/response/get-rewards-response.dto';
import { RewardItemModel } from '../entities/reward-item.entity';
import { UserRewardModel } from '../entities/user-reward.entity';

@Injectable()
export class RewardsRepository {
  constructor(
    @InjectRepository(RewardItemModel)
    private readonly rewardItemsRepository: Repository<RewardItemModel>,
    @InjectRepository(UserRewardModel)
    private readonly userRewardsRepository: Repository<UserRewardModel>,
  ) {}

  async findRewardItems(): Promise<RewardItemModel[]> {
    return this.rewardItemsRepository.find({ order: { code: 'ASC' } });
  }

  async findSummaryByUserId(
    userId: number,
  ): Promise<EarnedRewardResponseDto[]> {
    return this.userRewardsRepository
      .createQueryBuilder('userReward')
      .innerJoin('userReward.reward', 'reward')
      .select('reward.code', 'code')
      .addSelect('reward.kind', 'kind')
      .addSelect('reward.name', 'name')
      .addSelect('COUNT(*)::int', 'count')
      .addSelect('MAX(userReward.earnedAt)', 'lastEarnedAt')
      .where('userReward.userId = :userId', { userId })
      .groupBy('reward.code')
      .orderBy('reward.code')
      .getRawMany<EarnedRewardResponseDto>();
  }

  async findByKindAndPeriod(
    userId: number,
    kind: RewardKind,
    earnedPeriod: string,
    manager?: EntityManager,
  ): Promise<UserRewardModel | null> {
    const repository =
      manager?.getRepository(UserRewardModel) ?? this.userRewardsRepository;

    return repository.findOne({
      where: { userId, earnedPeriod, reward: { kind } },
      relations: { reward: true },
    });
  }
}

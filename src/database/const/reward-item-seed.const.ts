import { RewardKind } from 'src/rewards/const/reward-kind.const';
import { RewardItemModel } from 'src/rewards/entities/reward-item.entity';

export const REWARD_ITEM_SEEDS: RewardItemModel[] = [
  {
    code: 'small_trophy',
    kind: RewardKind.WEEKLY_TROPHY,
    name: '작은 트로피',
  },
  {
    code: 'cleaning_trophy',
    kind: RewardKind.CLEANING_TROPHY,
    name: '대청소 트로피',
  },
];

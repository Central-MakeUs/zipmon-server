import { RewardKind } from 'src/rewards/const/reward-kind.const';
import { RewardItemModel } from 'src/rewards/entities/reward-item.entity';

export const REWARD_ITEM_SEEDS: RewardItemModel[] = [
  {
    code: 'small_trophy',
    kind: RewardKind.WEEKLY_TROPHY,
    name: '작은 트로피',
  },
  {
    code: 'deep_cleaning_trophy',
    kind: RewardKind.DEEP_CLEANING_TROPHY,
    name: '대청소 트로피',
  },
  /** 꽃의 `code` 는 `FLOWER_CODES` 와 같아야 한다. */
  { code: 'tulip', kind: RewardKind.FLOWER, name: '튤립 화분' },
  { code: 'sunflower', kind: RewardKind.FLOWER, name: '해바라기 화분' },
  { code: 'daisy', kind: RewardKind.FLOWER, name: '데이지 화분' },
];

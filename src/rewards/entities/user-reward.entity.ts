import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { UserModel } from 'src/users/entities/users.entity';
import { RewardItemModel } from './reward-item.entity';

/** 유니크가 같은 기간에 같은 기념품을 두 번 받는 것을 막는다. 선반은 종류마다 하나만 놓고 행 수를 "×3"처럼 보여 준다. */
@Entity('user_rewards')
@Unique(['userId', 'rewardCode', 'earnedPeriod'])
export class UserRewardModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  @ManyToOne(() => RewardItemModel)
  @JoinColumn({ name: 'reward_code' })
  reward: RewardItemModel;

  @Column({ type: 'varchar', length: 30 })
  rewardCode: string;

  /** 큰 몬스터는 그 주 월요일('2026-12-21'), 대청소는 그 달('2026-12'). */
  @Column({ type: 'varchar', length: 10 })
  earnedPeriod: string;

  @Column({ type: 'timestamptz' })
  earnedAt: Date;
}

import { Column, Entity, PrimaryColumn } from 'typeorm';
import { RewardKind } from '../const/reward-kind.const';

/** 코드 문자열이 곧 PK 인 마스터 테이블이라 `BaseModel` 을 상속하지 않는다. 시드 스크립트로만 바뀐다. */
@Entity('reward_items')
export class RewardItemModel {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  code: string;

  @Column({ type: 'varchar', length: 20 })
  kind: RewardKind;

  @Column({ type: 'varchar', length: 30 })
  name: string;
}

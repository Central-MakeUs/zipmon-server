import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { UserModel } from 'src/users/entities/users.entity';
import { DeepCleaningStatus } from '../const/deep-cleaning-status.const';

/**
 * 대청소 한 번이 한 행이다. 체크 여부는 저장하지 않는다 — `chore_records` 에 이 대청소와
 * 그 집안일의 행이 있으면 체크된 것이다. 예약과 진행 중을 합쳐 사용자마다 하나라서 부분 유니크로 막는다.
 */
@Entity('deep_cleanings')
@Index(['userId', 'status'])
@Index(['userId', 'finishedAt'])
@Index('UQ_deep_cleanings_user_open', ['userId'], {
  unique: true,
  where: `"status" IN ('scheduled', 'in_progress')`,
})
export class DeepCleaningModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  /** "지금 시작"이면 null 이다. */
  @Column({ type: 'timestamptz', nullable: true })
  scheduledAt: Date | null;

  @Column({ type: 'varchar', length: 12 })
  status: DeepCleaningStatus;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  finishedAt: Date | null;

  /**
   * 체크리스트에 넣은 `user_chores.id` 배열이고 배열 순서가 화면 순서다. 배열 안의 id 는 FK 로 막을 수 없어서
   * 만들 때 서버가 그 사용자의 삭제되지 않은 집안일인지 확인한다. 시작한 뒤에는 바꾸지 않는다.
   */
  @Column({ type: 'int', array: true })
  choreIds: number[];
}

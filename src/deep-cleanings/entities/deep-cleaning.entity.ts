import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { UserModel } from 'src/users/entities/users.entity';

/**
 * 끝낸 대청소 한 번이 한 행이다. 진행 중인 것은 앱이 기기에 두고 서버는 모른다. 무엇을 끝냈는지는 저장하지 않는다 —
 * `chore_records` 에 이 대청소와 그 집안일의 행이 있으면 끝낸 것이다.
 */
@Entity('deep_cleanings')
@Unique(['userId', 'requestId'])
export class DeepCleaningModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  /** 앱이 대청소마다 만든 id. 연속으로 눌러도 한 번만 기록되게 한다. */
  @Column({ type: 'uuid' })
  requestId: string;

  /** 서버가 요청을 받은 시각이다. 이 대청소의 기록·재운 시각·받은 시각과 같은 값이다. */
  @Column({ type: 'timestamptz' })
  finishedAt: Date;

  /** 체크리스트에 있던 `user_chores.id` 배열. 절반 이상 했는지 볼 때 쓴다. 배열 안의 id 는 FK 로 막을 수 없어서 서버가 확인한다. */
  @Column({ type: 'int', array: true })
  choreIds: number[];
}

import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { DeepCleaningModel } from 'src/deep-cleanings/entities/deep-cleaning.entity';
import { UserModel } from 'src/users/entities/users.entity';
import { ChoreRecordSource } from '../const/chore-record-source.const';
import { UserChoreModel } from './user-chore.entity';

/**
 * 처치 한 번이 한 행이다. 유니크는 한 대청소에 같은 집안일이 두 번 들어가는 것을 막는다 —
 * `deep_cleaning_id` 가 null 인 행(timer·already_done)끼리는 PostgreSQL 이 겹친다고 보지 않는다.
 */
@Entity('chore_records')
@Index(['userChoreId', 'doneAt'])
@Index(['userId', 'doneAt'])
@Unique(['deepCleaningId', 'userChoreId'])
@Unique(['userId', 'requestId'])
export class ChoreRecordModel extends BaseModel {
  /** 기간별 조회(날짜별 기록, 이번 주 카드)를 JOIN 없이 하려고 둔다. */
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  @ManyToOne(() => UserChoreModel)
  @JoinColumn({ name: 'user_chore_id' })
  userChore: UserChoreModel;

  @Column()
  userChoreId: number;

  @Column({ type: 'varchar', length: 20 })
  source: ChoreRecordSource;

  /** source 가 deep_cleaning 일 때만 값이 있다. 행이 있으면 그 대청소에서 한 것이다. */
  @ManyToOne(() => DeepCleaningModel, { nullable: true })
  @JoinColumn({ name: 'deep_cleaning_id' })
  deepCleaning: DeepCleaningModel | null;

  @Column({ type: 'int', nullable: true })
  deepCleaningId: number | null;

  /** 서버가 요청을 받은 시각이다. 다음 등장일과 기간별 조회의 기준. */
  @Column({ type: 'timestamptz' })
  doneAt: Date;

  /** timer 만 값이 있다. 예상 시간은 이 값이 있는 기록으로만 계산한다. */
  @Column({ type: 'int', nullable: true })
  durationSec: number | null;

  /** 처치 직전의 다음 등장일. 되돌리기에 쓰고, 같은 집안일의 바로 앞 기록이 보여 줄 다음 등장일이기도 하다. */
  @Column({ type: 'date', nullable: true })
  prevNextAppearOn: string | null;

  /** 앱이 요청마다 만든 id. 연속으로 눌러도 한 번만 기록되게 한다. 대청소에서 한 것은 null 이고 `deep_cleanings` 에 있다. */
  @Column({ type: 'uuid', nullable: true })
  requestId: string | null;
}

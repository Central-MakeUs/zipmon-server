import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { UserModel } from 'src/users/entities/users.entity';
import { PushType } from '../const/push-type.const';

/**
 * 행을 먼저 넣고, 넣는 데 성공했을 때만 보낸다. 유니크가 같은 날 같은 알림을 한 번으로 막아
 * 두 서버가 동시에 보내려 해도 한 번만 나간다.
 */
@Entity('push_logs')
@Unique(['userId', 'type', 'sentOn'])
export class PushLogModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  @Column({ type: 'varchar', length: 30 })
  type: PushType;

  /** 사용자의 현지 날짜(YYYY-MM-DD). */
  @Column({ type: 'date' })
  sentOn: string;

  @Column({ type: 'varchar', length: 200 })
  body: string;

  @Column({ type: 'timestamptz' })
  sentAt: Date;
}

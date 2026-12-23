import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { UserModel } from 'src/users/entities/users.entity';
import { BossStatus } from '../const/boss-status.const';

/**
 * 한 주에 한 마리다. 남은 칸은 저장하지 않는다 — 끝낸 집안일 1개가 1칸이라 `chore_records` 에서
 * 날짜별로 min(하루 상한, 그날 끝낸 수)를 더해 `total_cells` 에서 뺀다.
 */
@Entity('weekly_bosses')
@Unique(['userId', 'weekStart'])
export class WeeklyBossModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  /** 그 주 월요일(YYYY-MM-DD). */
  @Column({ type: 'date' })
  weekStart: string;

  /** 만들 때의 체력을 적어 둔다 — 나중에 체력 규칙을 바꿔도 지난 주 기록이 틀어지지 않는다. */
  @Column({ type: 'smallint' })
  totalCells: number;

  @Column({ type: 'varchar', length: 10, default: BossStatus.ACTIVE })
  status: BossStatus;

  /** 재운 뒤에 집안일을 되돌려도 재운 상태는 그대로 둔다. */
  @Column({ type: 'timestamptz', nullable: true })
  defeatedAt: Date | null;
}

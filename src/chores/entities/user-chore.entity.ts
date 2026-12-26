import {
  Check,
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { FurnitureModel } from 'src/sections/entities/furniture.entity';
import { ZoneModel } from 'src/sections/entities/zone.entity';
import { UserModel } from 'src/users/entities/users.entity';
import { CYCLE_DAYS_MAX, CYCLE_DAYS_MIN } from '../const/chore.const';
import { ChoreTemplateModel } from './chore-template.entity';

/**
 * 기본 집안일을 고른 것과 직접 추가한 것이 같은 테이블에 들어간다.
 * 몬스터 상태는 저장하지 않고 이 행들에서 구역 단위로 계산한다.
 * 부분 유니크는 같은 기본 집안일이 둘 생기는 것을 막는다 — 직접 추가한 집안일은 `template_id` 가 null 이라 걸리지 않는다.
 */
@Entity('user_chores')
@Index(['userId', 'nextAppearOn'])
@Index(['userId', 'zoneCode'])
@Index('UQ_user_chores_user_template_active', ['userId', 'templateId'], {
  unique: true,
  where: `"deleted_at" IS NULL`,
})
@Check(`"cycle_days" BETWEEN ${CYCLE_DAYS_MIN} AND ${CYCLE_DAYS_MAX}`)
export class UserChoreModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  @ManyToOne(() => ZoneModel)
  @JoinColumn({ name: 'zone_code' })
  zone: ZoneModel;

  @Column({ type: 'varchar', length: 20 })
  zoneCode: string;

  /** 직접 추가한 집안일은 null 이다. */
  @ManyToOne(() => ChoreTemplateModel, { nullable: true })
  @JoinColumn({ name: 'template_id' })
  template: ChoreTemplateModel | null;

  @Column({ type: 'int', nullable: true })
  templateId: number | null;

  @ManyToOne(() => FurnitureModel, { nullable: true })
  @JoinColumn({ name: 'furniture_code' })
  furniture: FurnitureModel | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  furnitureCode: string | null;

  @Column({ type: 'varchar', length: 30 })
  name: string;

  /** null 이면 주기가 없고 앞 집안일(`template.followsTemplateId`)을 끝낸 다음 날 나타난다. */
  @Column({ type: 'smallint', nullable: true })
  cycleDays: number | null;

  @Column({ type: 'smallint' })
  baseMinutes: number;

  /** 직접 추가한 집안일만 쓴다(0~5개). 앱이 만든 집안일은 동작을 고칠 수 없어서 항상 null 이고 템플릿의 steps 를 쓴다. */
  @Column({ type: 'text', array: true, nullable: true })
  customSteps: string[] | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastDoneAt: Date | null;

  /** 사용자의 현지 날짜(YYYY-MM-DD). 미뤘다가 다시 깨어나도 밀린 날은 이 날짜부터 센다. null 이면 앞 집안일을 끝내기를 기다린다. */
  @Column({ type: 'date', nullable: true })
  nextAppearOn: string | null;

  /**
   * 마지막으로 깨어난 날. 하루 상한은 하루에 한 번만 고르고 여기 적어 둔다 —
   * 조회할 때마다 계산하면 한 마리를 재울 때마다 다음 구역이 깨어난다.
   */
  @Column({ type: 'date', nullable: true })
  wokenOn: string | null;

  @Column({ type: 'date', nullable: true })
  snoozedUntil: string | null;

  /** 지난 처치 기록과 대청소 체크리스트가 이 행을 가리키므로 행을 지우지 않는다. */
  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}

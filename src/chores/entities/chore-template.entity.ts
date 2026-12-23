import { Check, Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { FurnitureModel } from 'src/sections/entities/furniture.entity';
import { ZoneModel } from 'src/sections/entities/zone.entity';
import { CYCLE_DAYS_MAX, CYCLE_DAYS_MIN } from '../const/chore.const';

/** 앱이 주는 기본 집안일(마스터). 시드 스크립트로만 바뀌고, 사용자가 고르면 `user_chores` 로 복사된다. */
@Entity('chore_templates')
@Check(`"cycle_days" BETWEEN ${CYCLE_DAYS_MIN} AND ${CYCLE_DAYS_MAX}`)
export class ChoreTemplateModel extends BaseModel {
  /** 구역은 가구가 아니라 이 컬럼으로 정한다 — 가구 하나를 두 구역의 집안일이 같이 쓰는 경우가 있다. */
  @ManyToOne(() => ZoneModel)
  @JoinColumn({ name: 'zone_code' })
  zone: ZoneModel;

  @Column({ type: 'varchar', length: 20 })
  zoneCode: string;

  @ManyToOne(() => FurnitureModel, { nullable: true })
  @JoinColumn({ name: 'furniture_code' })
  furniture: FurnitureModel | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  furnitureCode: string | null;

  @Column({ type: 'varchar', length: 30 })
  name: string;

  @Column({ type: 'smallint' })
  cycleDays: number;

  @Column({ type: 'smallint' })
  baseMinutes: number;

  /** 단계 문구 0~5개. 첫 값이 첫 동작이다. 서버는 안을 들여다보지 않고 통째로 내려준다. */
  @Column({ type: 'text', array: true })
  steps: string[];

  @Column({ type: 'smallint' })
  sort: number;
}

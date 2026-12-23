import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { ZoneModel } from './zone.entity';

/**
 * 코드 문자열이 곧 PK 인 마스터 테이블이라 `BaseModel` 을 상속하지 않는다. 시드 스크립트로만 바뀐다.
 * 가구는 모든 사용자에게 처음부터 전부 있고 옮길 수 없어서 위치·표시 여부 컬럼이 없다.
 */
@Entity('furniture')
export class FurnitureModel {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  code: string;

  @ManyToOne(() => ZoneModel)
  @JoinColumn({ name: 'zone_code' })
  zone: ZoneModel;

  @Column({ type: 'varchar', length: 20 })
  zoneCode: string;

  @Column({ type: 'varchar', length: 30 })
  name: string;

  /** 구역 몬스터가 앞에 설 순서. 1이 가장 먼저고, null 이면 이 가구 앞에는 서지 않는다. */
  @Column({ type: 'smallint', nullable: true })
  standOrder: number | null;
}

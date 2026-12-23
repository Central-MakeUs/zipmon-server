import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { MonsterTypeModel } from './monster-type.entity';

/** 코드 문자열이 곧 PK 인 마스터 테이블이라 `BaseModel` 을 상속하지 않는다. 시드 스크립트로만 바뀐다. */
@Entity('sections')
export class SectionModel {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @ManyToOne(() => MonsterTypeModel)
  @JoinColumn({ name: 'monster_type_code' })
  monsterType: MonsterTypeModel;

  @Column({ type: 'varchar', length: 20 })
  monsterTypeCode: string;

  @Column({ type: 'varchar', length: 20 })
  name: string;

  /** 섹션 탭 순서. 하루 5마리 상한에서 동점일 때도 이 순서를 쓴다. */
  @Column({ type: 'smallint' })
  sort: number;
}

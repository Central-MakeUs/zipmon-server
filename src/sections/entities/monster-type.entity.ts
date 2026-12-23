import { Column, Entity, PrimaryColumn } from 'typeorm';

/** 코드 문자열이 곧 PK 인 마스터 테이블이라 `BaseModel` 을 상속하지 않는다. 시드 스크립트로만 바뀐다. */
@Entity('monster_types')
export class MonsterTypeModel {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Column({ type: 'varchar', length: 20 })
  name: string;
}

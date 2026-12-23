import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { SectionModel } from './section.entity';

/** 코드 문자열이 곧 PK 인 마스터 테이블이라 `BaseModel` 을 상속하지 않는다. 시드 스크립트로만 바뀐다. */
@Entity('zones')
export class ZoneModel {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @ManyToOne(() => SectionModel)
  @JoinColumn({ name: 'section_code' })
  section: SectionModel;

  @Column({ type: 'varchar', length: 20 })
  sectionCode: string;

  @Column({ type: 'varchar', length: 20 })
  name: string;

  /** 몬스터 종류는 섹션이, 색은 구역이 정한다. */
  @Column({ type: 'varchar', length: 20 })
  monsterColor: string;

  /** 섹션 안에서의 순서. 하루 5마리 상한에서 동점일 때도 이 순서를 쓴다. */
  @Column({ type: 'smallint' })
  sort: number;
}

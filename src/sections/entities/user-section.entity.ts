import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { UserModel } from 'src/users/entities/users.entity';
import { SectionModel } from './section.entity';

/** 1차는 섹션 3개가 모두에게 고정이라 계정을 만들 때 3행을 함께 넣는다. */
@Entity('user_sections')
@Unique(['userId', 'sectionCode'])
export class UserSectionModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  @ManyToOne(() => SectionModel)
  @JoinColumn({ name: 'section_code' })
  section: SectionModel;

  @Column({ type: 'varchar', length: 20 })
  sectionCode: string;
}

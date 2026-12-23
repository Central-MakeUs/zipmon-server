import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { UserModel } from 'src/users/entities/users.entity';

/** 로그인 한 번이 한 행이라 기기마다 따로 생긴다. 토큰 원문은 저장하지 않는다. */
@Entity('refresh_tokens')
@Index(['userId'])
export class RefreshTokenModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  /** SHA-256 해시의 16진수 64자. */
  @Column({ type: 'char', length: 64, unique: true })
  tokenHash: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;
}

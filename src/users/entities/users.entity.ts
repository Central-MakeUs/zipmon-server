import { Column, Entity, Unique } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import {
  AVATAR_NO_MIN,
  DEFAULT_TIMEZONE,
  NICKNAME_MAX_LENGTH,
} from '../const/profile.const';
import { Provider } from '../const/providers.const';

@Entity('users')
@Unique(['authProvider', 'providerUid'])
export class UserModel extends BaseModel {
  @Column({ type: 'varchar', length: 10 })
  authProvider: Provider;

  @Column({ type: 'varchar', length: 255 })
  providerUid: string;

  /** 행은 로그인에서 생기고 닉네임은 그다음 화면에서 정해지므로 온보딩 전에는 null 이다. */
  @Column({
    type: 'varchar',
    length: NICKNAME_MAX_LENGTH,
    nullable: true,
    unique: true,
  })
  nickname: string | null;

  @Column({ type: 'smallint', default: AVATAR_NO_MIN })
  avatarNo: number;

  /** 등장일과 알림 시각을 계산하는 기준이다(IANA 이름). */
  @Column({ type: 'varchar', length: 40, default: DEFAULT_TIMEZONE })
  timezone: string;

  @Column({ type: 'timestamptz', nullable: true })
  onboardedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  firstKillAt: Date | null;
}

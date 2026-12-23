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

  /**
   * 약관에 동의한 시각. 로그인 화면의 안내 문구로 동의를 받으므로 계정을 만들 때 적고 다시 바꾸지 않는다.
   * null 은 이 컬럼이 생기기 전에 만든 계정뿐이다.
   */
  @Column({ type: 'timestamptz', nullable: true })
  termsAgreedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  onboardedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  firstKillAt: Date | null;

  /**
   * 오늘 깨어날 집안일을 마지막으로 고른 날(사용자의 현지 날짜, YYYY-MM-DD). `user_chores.woken_on` 으로는
   * 판단할 수 없다 — 직접 깨우기도 거기에 오늘을 적는다.
   */
  @Column({ type: 'date', nullable: true })
  lastPickedOn: string | null;
}

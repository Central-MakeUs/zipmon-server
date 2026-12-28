import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseModel } from 'src/common/entities/base.entity';
import { UserModel } from 'src/users/entities/users.entity';
import { DevicePlatform } from '../const/device-platform.const';

@Entity('user_devices')
@Index(['userId'])
export class UserDeviceModel extends BaseModel {
  @ManyToOne(() => UserModel, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserModel;

  @Column()
  userId: number;

  @Column({ type: 'varchar', length: 10 })
  platform: DevicePlatform;

  /** FCM 토큰. 기기를 이 값으로 구분한다. */
  @Column({ type: 'varchar', length: 255, unique: true })
  pushToken: string;

  /** 설정 화면의 on/off. 폰(OS)의 알림 허용 여부는 앱이 폰에 직접 물어보므로 저장하지 않는다. */
  @Column({ name: 'push_on', type: 'boolean', default: true })
  isPushOn: boolean;
}

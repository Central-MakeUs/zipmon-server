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

  /** 앱이 설치 때 만든 id. 푸시 토큰은 바뀔 수 있어서 기기를 이 값으로 알아본다. */
  @Column({ type: 'uuid', unique: true })
  installationId: string;

  @Column({ type: 'varchar', length: 10 })
  platform: DevicePlatform;

  /** FCM 토큰. */
  @Column({ type: 'varchar', length: 255, unique: true })
  pushToken: string;

  /** 설정 화면의 on/off. 폰(OS)의 알림 허용 여부는 앱이 폰에 직접 물어보므로 저장하지 않는다. */
  @Column({ type: 'boolean', default: true })
  pushOn: boolean;
}

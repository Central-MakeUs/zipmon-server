import { Injectable } from '@nestjs/common';
import { UserDevicesRepository } from './repositories/user-devices.repository';

@Injectable()
export class NotificationsService {
  constructor(private readonly userDevicesRepository: UserDevicesRepository) {}

  /** 그 사용자의 기기가 아니면 아무것도 지우지 않는다. */
  async deleteDevice(userId: number, pushToken: string): Promise<void> {
    await this.userDevicesRepository.deleteByUserIdAndPushToken(
      userId,
      pushToken,
    );
  }
}

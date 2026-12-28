import { Injectable, NotFoundException } from '@nestjs/common';
import { PushMessage, PushResult } from '../const/fcm.const';
import { NOTIFICATIONS_MESSAGE } from '../const/notifications-message.const';
import { PushType } from '../const/push-type.const';
import { RegisterDeviceDto } from '../dto/request/register-device.dto';
import { UpdateDeviceDto } from '../dto/request/update-device.dto';
import { RegisterDeviceResponseDto } from '../dto/response/register-device-response.dto';
import { UpdateDeviceResponseDto } from '../dto/response/update-device-response.dto';
import { PushLogsRepository } from '../repositories/push-logs.repository';
import { UserDevicesRepository } from '../repositories/user-devices.repository';
import { FcmService } from './fcm.service';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly fcmService: FcmService,
    private readonly userDevicesRepository: UserDevicesRepository,
    private readonly pushLogsRepository: PushLogsRepository,
  ) {}

  async registerDevice(
    body: RegisterDeviceDto,
    userId: number,
  ): Promise<RegisterDeviceResponseDto> {
    await this.userDevicesRepository.upsert(
      userId,
      body.platform,
      body.pushToken,
    );
    const device = await this.userDevicesRepository.findByPushToken(
      body.pushToken,
    );
    if (!device) {
      throw new NotFoundException(NOTIFICATIONS_MESSAGE.DEVICE_NOT_FOUND);
    }

    return { id: device.id, isPushOn: device.isPushOn };
  }

  async updateDevice(
    id: number,
    body: UpdateDeviceDto,
    userId: number,
  ): Promise<UpdateDeviceResponseDto> {
    const isUpdated = await this.userDevicesRepository.updatePushOn(
      id,
      userId,
      body.isPushOn,
    );
    if (!isUpdated) {
      throw new NotFoundException(NOTIFICATIONS_MESSAGE.DEVICE_NOT_FOUND);
    }

    return { id, isPushOn: body.isPushOn };
  }

  /** 그 사용자의 기기가 아니면 아무것도 지우지 않는다. */
  async deleteDevice(userId: number, pushToken: string): Promise<void> {
    await this.userDevicesRepository.deleteByUserIdAndPushToken(
      userId,
      pushToken,
    );
  }

  canSendPush(): boolean {
    return this.fcmService.isConfigured();
  }

  async findUserIdsWithPushOn(userIds: number[]): Promise<Set<number>> {
    return this.userDevicesRepository.findUserIdsWithPushOn(userIds);
  }

  /**
   * 기록을 먼저 넣고, 넣는 데 성공했을 때만 보낸다. 서버 둘이 동시에 불러도 한 번만 나간다.
   * 보냈으면 true.
   */
  async sendOncePerDay(
    userId: number,
    type: PushType,
    sentOn: string,
    message: PushMessage,
  ): Promise<boolean> {
    const isFirst = await this.pushLogsRepository.createIfAbsent({
      userId,
      type,
      sentOn,
      body: message.body,
      sentAt: new Date(),
    });
    if (!isFirst) return false;

    const devices = await this.userDevicesRepository.findPushOnByUserId(userId);
    for (const device of devices) {
      const result = await this.fcmService.send(device.pushToken, message);
      if (result === PushResult.UNREGISTERED) {
        await this.userDevicesRepository.deleteById(device.id);
      }
    }

    return true;
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { DevicePlatform } from '../const/device-platform.const';
import { UserDeviceModel } from '../entities/user-device.entity';

@Injectable()
export class UserDevicesRepository {
  constructor(
    @InjectRepository(UserDeviceModel)
    private readonly userDevicesRepository: Repository<UserDeviceModel>,
  ) {}

  async findByPushToken(pushToken: string): Promise<UserDeviceModel | null> {
    return this.userDevicesRepository.findOne({ where: { pushToken } });
  }

  async findPushOnByUserId(userId: number): Promise<UserDeviceModel[]> {
    return this.userDevicesRepository.find({
      where: { userId, isPushOn: true },
    });
  }

  async findUserIdsWithPushOn(userIds: number[]): Promise<Set<number>> {
    if (userIds.length === 0) return new Set();

    const devices = await this.userDevicesRepository.find({
      select: { id: true, userId: true },
      where: { userId: In(userIds), isPushOn: true },
    });

    return new Set(devices.map((device) => device.userId));
  }

  /** 있던 토큰이면 주인과 플랫폼만 바꾼다. `push_on` 은 건드리지 않는다. */
  async upsert(
    userId: number,
    platform: DevicePlatform,
    pushToken: string,
  ): Promise<void> {
    await this.userDevicesRepository.upsert({ userId, platform, pushToken }, [
      'pushToken',
    ]);
  }

  async updatePushOn(
    id: number,
    userId: number,
    isPushOn: boolean,
  ): Promise<boolean> {
    const result = await this.userDevicesRepository.update(
      { id, userId },
      { isPushOn },
    );

    return (result.affected ?? 0) > 0;
  }

  async deleteById(id: number): Promise<void> {
    await this.userDevicesRepository.delete({ id });
  }

  async deleteByUserIdAndPushToken(
    userId: number,
    pushToken: string,
  ): Promise<void> {
    await this.userDevicesRepository.delete({ userId, pushToken });
  }
}

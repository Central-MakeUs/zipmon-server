import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserDeviceModel } from '../entities/user-device.entity';

@Injectable()
export class UserDevicesRepository {
  constructor(
    @InjectRepository(UserDeviceModel)
    private readonly userDevicesRepository: Repository<UserDeviceModel>,
  ) {}

  async deleteByUserIdAndPushToken(
    userId: number,
    pushToken: string,
  ): Promise<void> {
    await this.userDevicesRepository.delete({ userId, pushToken });
  }
}

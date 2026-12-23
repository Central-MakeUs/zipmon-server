import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserDeviceModel } from './entities/user-device.entity';
import { PushLogModel } from './entities/push-log.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserDeviceModel, PushLogModel])],
})
export class NotificationsModule {}

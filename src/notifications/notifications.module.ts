import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PushLogModel } from './entities/push-log.entity';
import { UserDeviceModel } from './entities/user-device.entity';
import { NotificationsService } from './notifications.service';
import { UserDevicesRepository } from './repositories/user-devices.repository';

@Module({
  imports: [TypeOrmModule.forFeature([UserDeviceModel, PushLogModel])],
  exports: [NotificationsService],
  providers: [NotificationsService, UserDevicesRepository],
})
export class NotificationsModule {}

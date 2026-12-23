import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthTokenModule } from 'src/auth-token/auth-token.module';
import { DevicesController } from './devices.controller';
import { PushLogModel } from './entities/push-log.entity';
import { UserDeviceModel } from './entities/user-device.entity';
import { PushLogsRepository } from './repositories/push-logs.repository';
import { UserDevicesRepository } from './repositories/user-devices.repository';
import { FcmService } from './services/fcm.service';
import { NotificationsService } from './services/notifications.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserDeviceModel, PushLogModel]),
    AuthTokenModule,
  ],
  exports: [NotificationsService],
  controllers: [DevicesController],
  providers: [
    NotificationsService,
    FcmService,
    UserDevicesRepository,
    PushLogsRepository,
  ],
})
export class NotificationsModule {}

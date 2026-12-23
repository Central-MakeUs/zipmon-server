import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { DevicePlatform } from '../../const/device-platform.const';
import { PUSH_TOKEN_MAX_LENGTH } from '../../const/fcm.const';
import { NOTIFICATIONS_MESSAGE } from '../../const/notifications-message.const';

export class RegisterDeviceDto {
  @ApiProperty({ enum: DevicePlatform })
  @IsEnum(DevicePlatform, { message: NOTIFICATIONS_MESSAGE.INVALID_PLATFORM })
  platform: DevicePlatform;

  @ApiProperty({ description: 'FCM 토큰' })
  @IsString({ message: NOTIFICATIONS_MESSAGE.INVALID_PUSH_TOKEN })
  @IsNotEmpty({ message: NOTIFICATIONS_MESSAGE.INVALID_PUSH_TOKEN })
  @MaxLength(PUSH_TOKEN_MAX_LENGTH, {
    message: NOTIFICATIONS_MESSAGE.INVALID_PUSH_TOKEN,
  })
  pushToken: string;
}

import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean } from 'class-validator';
import { NOTIFICATIONS_MESSAGE } from '../../const/notifications-message.const';

export class UpdateDeviceDto {
  /** 전역 파이프의 자동 변환은 문자열 "false" 를 true 로 바꾼다. 보낸 값 그대로 검사한다. */
  @ApiProperty()
  @Transform(({ obj }: { obj: { isPushOn: unknown } }) => obj.isPushOn)
  @IsBoolean({ message: NOTIFICATIONS_MESSAGE.INVALID_PUSH_ON })
  isPushOn: boolean;
}

import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { USERS_MESSAGE } from '../../const/users-message.const';

export class GetNicknameAvailabilityQueryDto {
  /** 규칙에 어긋난 닉네임도 400 이 아니라 응답의 `invalid` 로 알려 주므로 여기서 패턴을 보지 않는다. */
  @ApiProperty({ example: '먼지사냥꾼' })
  @IsString({ message: USERS_MESSAGE.NICKNAME_REQUIRED })
  nickname: string;
}

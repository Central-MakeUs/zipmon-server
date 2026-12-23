import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  AVATAR_NO_MAX,
  AVATAR_NO_MIN,
  NICKNAME_PATTERN,
  TIMEZONE_MAX_LENGTH,
} from '../../const/profile.const';
import { USERS_MESSAGE } from '../../const/users-message.const';
import { IsTimeZone } from '../../validators/is-time-zone.validator';

export class UpdateUserDto {
  @ApiPropertyOptional({ description: '한글·영문·숫자 2~10자' })
  @IsOptional()
  @Matches(NICKNAME_PATTERN, { message: USERS_MESSAGE.INVALID_NICKNAME })
  nickname?: string;

  @ApiPropertyOptional({ minimum: AVATAR_NO_MIN, maximum: AVATAR_NO_MAX })
  @IsOptional()
  @IsInt({ message: USERS_MESSAGE.INVALID_AVATAR })
  @Min(AVATAR_NO_MIN, { message: USERS_MESSAGE.INVALID_AVATAR })
  @Max(AVATAR_NO_MAX, { message: USERS_MESSAGE.INVALID_AVATAR })
  avatarNo?: number;

  @ApiPropertyOptional({ description: 'IANA 이름', example: 'Asia/Seoul' })
  @IsOptional()
  @IsTimeZone({ message: USERS_MESSAGE.INVALID_TIMEZONE })
  @MaxLength(TIMEZONE_MAX_LENGTH, { message: USERS_MESSAGE.INVALID_TIMEZONE })
  timezone?: string;
}

import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { AUTH_MESSAGE } from '../../const/auth-message.const';

export class ReissueTokenDto {
  @ApiProperty({ description: '가지고 있던 재발급 토큰' })
  @IsString({ message: AUTH_MESSAGE.REFRESH_TOKEN_REQUIRED })
  @IsNotEmpty({ message: AUTH_MESSAGE.REFRESH_TOKEN_REQUIRED })
  refreshToken: string;
}

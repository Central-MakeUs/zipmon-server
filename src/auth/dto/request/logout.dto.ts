import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { AUTH_MESSAGE } from '../../const/auth-message.const';

export class LogoutDto {
  @ApiProperty({ description: '지울 재발급 토큰' })
  @IsString({ message: AUTH_MESSAGE.REFRESH_TOKEN_REQUIRED })
  @IsNotEmpty({ message: AUTH_MESSAGE.REFRESH_TOKEN_REQUIRED })
  refreshToken: string;

  @ApiPropertyOptional({
    description: '이 기기의 푸시 토큰. 알림을 허용하지 않았으면 뺀다',
  })
  @IsOptional()
  @IsString({ message: AUTH_MESSAGE.INVALID_PUSH_TOKEN })
  pushToken?: string;
}

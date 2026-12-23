import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { AUTH_MESSAGE } from '../../const/auth-message.const';

export class DeleteMyAccountDto {
  @ApiPropertyOptional({
    description:
      '애플 계정만 필수. 탈퇴 직전에 애플 인증을 한 번 더 해서 받은 값(5분 안에 한 번만 쓸 수 있다)',
  })
  @IsOptional()
  @IsString({ message: AUTH_MESSAGE.INVALID_AUTHORIZATION_CODE })
  authorizationCode?: string;
}

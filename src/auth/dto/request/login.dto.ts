import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { Provider } from 'src/users/const/providers.const';
import { AUTH_MESSAGE } from '../../const/auth-message.const';

export class LoginDto {
  @ApiProperty({ enum: Provider, example: Provider.GOOGLE })
  @IsEnum(Provider, { message: AUTH_MESSAGE.INVALID_PROVIDER })
  provider: Provider;

  @ApiProperty({ description: '구글·애플이 준 ID 토큰' })
  @IsString({ message: AUTH_MESSAGE.ID_TOKEN_REQUIRED })
  @IsNotEmpty({ message: AUTH_MESSAGE.ID_TOKEN_REQUIRED })
  idToken: string;
}

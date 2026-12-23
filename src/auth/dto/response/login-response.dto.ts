import { ApiProperty } from '@nestjs/swagger';

export class LoginResponseDto {
  @ApiProperty({ description: '액세스 토큰(1시간)' })
  accessToken: string;

  @ApiProperty({ description: '재발급 토큰(60일, 한 번만 쓸 수 있다)' })
  refreshToken: string;

  @ApiProperty({ description: '온보딩을 끝냈는지', example: false })
  isOnboarded: boolean;
}

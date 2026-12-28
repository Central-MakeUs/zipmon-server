import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ClientIpThrottlerGuard } from 'src/common/guards/client-ip-throttler.guard';
import { LoginDto } from './dto/request/login.dto';
import { LogoutDto } from './dto/request/logout.dto';
import { ReissueTokenDto } from './dto/request/reissue-token.dto';
import { LoginResponseDto } from './dto/response/login-response.dto';
import { ReissueTokenResponseDto } from './dto/response/reissue-token-response.dto';
import { AuthService } from './services/auth.service';

@ApiTags('Auth API')
@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({ summary: '소셜 로그인 API' })
  @ApiResponse({ status: 200, description: '성공', type: LoginResponseDto })
  @UseGuards(ClientIpThrottlerGuard)
  @HttpCode(200)
  @Post('login')
  login(@Body() body: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login(body);
  }

  @ApiOperation({ summary: '토큰 재발급 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: ReissueTokenResponseDto,
  })
  @ApiResponse({
    status: 401,
    description:
      'LOGIN_EXPIRED — 없거나 이미 썼거나 만료된 토큰 — 로그인 화면으로 보낸다',
  })
  @HttpCode(200)
  @Post('refresh')
  reissueToken(
    @Body() body: ReissueTokenDto,
  ): Promise<ReissueTokenResponseDto> {
    return this.authService.reissueToken(body);
  }

  /** 액세스 토큰이 만료돼도 로그아웃할 수 있게 가드를 걸지 않는다. 주인은 재발급 토큰으로 찾는다. */
  @ApiOperation({ summary: '로그아웃 API' })
  @ApiResponse({ status: 204, description: '성공' })
  @HttpCode(204)
  @Post('logout')
  logout(@Body() body: LogoutDto): Promise<void> {
    return this.authService.logout(body);
  }
}

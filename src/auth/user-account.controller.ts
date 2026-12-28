import { Body, Controller, Delete, HttpCode, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { DeleteMyAccountDto } from './dto/request/delete-my-account.dto';
import { AuthService } from './services/auth.service';

/** 경로는 유저 아래지만 애플 토큰을 폐기해야 해서 auth 에 둔다. users 는 아래 층이라 auth 를 부를 수 없다. */
@ApiTags('Users API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/users')
export class UserAccountController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({ summary: '계정 삭제 API' })
  @ApiResponse({ status: 204, description: '성공' })
  @HttpCode(204)
  @Delete('me')
  deleteMyAccount(
    @Body() body: DeleteMyAccountDto,
    @UserId() userId: number,
  ): Promise<void> {
    return this.authService.deleteMyAccount(body, userId);
  }
}

import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { GetMyRoomResponseDto } from './dto/response/get-my-room-response.dto';
import { ChoresService } from './services/chores.service';

/** 경로는 유저 아래지만 화분을 처치 기록에서 계산하므로 여기에 둔다. */
@ApiTags('Users API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/users')
export class UserRoomController {
  constructor(private readonly choresService: ChoresService) {}

  @ApiOperation({ summary: '내 방 조회 API' })
  @ApiResponse({ status: 200, description: '성공', type: GetMyRoomResponseDto })
  @Get('me/room')
  getMyRoom(@UserId() userId: number): Promise<GetMyRoomResponseDto> {
    return this.choresService.getMyRoom(userId);
  }
}

import { Controller, Get, Header, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { BossesService } from './bosses.service';
import { GetBossCellsResponseDto } from './dto/response/get-boss-cells-response.dto';
import { GetCurrentBossResponseDto } from './dto/response/get-current-boss-response.dto';

@ApiTags('Bosses API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/bosses')
export class BossesController {
  constructor(private readonly bossesService: BossesService) {}

  @ApiOperation({ summary: '이번 주 큰 몬스터 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetCurrentBossResponseDto,
  })
  @Header('Cache-Control', 'no-store')
  @Get('current')
  getCurrentBoss(@UserId() userId: number): Promise<GetCurrentBossResponseDto> {
    return this.bossesService.getCurrentBoss(userId);
  }

  @ApiOperation({ summary: '이번 주 큰 몬스터의 채운 칸 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetBossCellsResponseDto,
  })
  @Header('Cache-Control', 'no-store')
  @Get('current/cells')
  getCurrentBossCells(
    @UserId() userId: number,
  ): Promise<GetBossCellsResponseDto> {
    return this.bossesService.getCurrentBossCells(userId);
  }
}

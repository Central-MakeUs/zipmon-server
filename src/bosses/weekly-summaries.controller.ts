import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { BossesService } from './bosses.service';
import { GetWeeklySummaryResponseDto } from './dto/response/get-weekly-summary-response.dto';

@ApiTags('Bosses API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/weekly-summaries')
export class WeeklySummariesController {
  constructor(private readonly bossesService: BossesService) {}

  @ApiOperation({ summary: '한 주 요약 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetWeeklySummaryResponseDto,
  })
  @Get(':weekStart')
  getWeeklySummary(
    @Param('weekStart') weekStart: string,
    @UserId() userId: number,
  ): Promise<GetWeeklySummaryResponseDto> {
    return this.bossesService.getWeeklySummary(weekStart, userId);
  }
}

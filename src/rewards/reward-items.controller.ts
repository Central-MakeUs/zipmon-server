import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetRewardItemsResponseDto } from './dto/response/get-reward-items-response.dto';
import { RewardsService } from './rewards.service';

@ApiTags('Rewards API')
@Controller('api/v1/reward-items')
export class RewardItemsController {
  constructor(private readonly rewardsService: RewardsService) {}

  @ApiOperation({ summary: '기념품 종류 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetRewardItemsResponseDto,
  })
  @ApiResponse({
    status: 304,
    description: '바뀌지 않음 — 저장해 둔 것을 쓴다',
  })
  @Header('Cache-Control', 'no-cache')
  @Get()
  getRewardItems(): Promise<GetRewardItemsResponseDto> {
    return this.rewardsService.findRewardItems();
  }
}

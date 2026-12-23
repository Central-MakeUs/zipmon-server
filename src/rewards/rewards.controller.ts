import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { GetRewardsResponseDto } from './dto/response/get-rewards-response.dto';
import { RewardsService } from './rewards.service';

@ApiTags('Rewards API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/rewards')
export class RewardsController {
  constructor(private readonly rewardsService: RewardsService) {}

  @ApiOperation({ summary: '내 기념품 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetRewardsResponseDto,
  })
  @Get()
  getRewards(@UserId() userId: number): Promise<GetRewardsResponseDto> {
    return this.rewardsService.findRewards(userId);
  }
}

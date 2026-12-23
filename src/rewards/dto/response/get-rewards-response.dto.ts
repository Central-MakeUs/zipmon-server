import { ApiProperty } from '@nestjs/swagger';
import { RewardItemResponseDto } from './get-reward-items-response.dto';

export class EarnedRewardResponseDto extends RewardItemResponseDto {
  @ApiProperty({ example: 3 })
  count: number;

  @ApiProperty({ description: '가장 최근에 받은 시각' })
  lastEarnedAt: Date;
}

export class GetRewardsResponseDto {
  @ApiProperty({ type: [EarnedRewardResponseDto] })
  rewards: EarnedRewardResponseDto[];
}

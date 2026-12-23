import { ApiProperty } from '@nestjs/swagger';
import { RewardKind } from '../../const/reward-kind.const';

export class RewardItemResponseDto {
  @ApiProperty({ example: 'small_trophy' })
  code: string;

  @ApiProperty({ enum: RewardKind })
  kind: RewardKind;

  @ApiProperty({ example: '작은 트로피' })
  name: string;
}

export class GetRewardItemsResponseDto {
  @ApiProperty({ type: [RewardItemResponseDto] })
  rewardItems: RewardItemResponseDto[];
}

import { ApiProperty } from '@nestjs/swagger';
import { BossStatus } from 'src/bosses/const/boss-status.const';
import { BossCellsResponseDto } from 'src/bosses/dto/response/boss-cells-response.dto';
import { RewardSummaryResponseDto } from 'src/rewards/dto/response/reward-summary-response.dto';
import { TrophyResult } from '../../const/trophy-result.const';

export class DeepCleaningBossResponseDto extends BossCellsResponseDto {
  @ApiProperty({ example: 2, description: '이 대청소가 줄인 칸' })
  reducedCells: number;

  @ApiProperty({ enum: [BossStatus.ACTIVE, BossStatus.DEFEATED] })
  status: BossStatus;
}

export class DeepCleaningTrophyResponseDto {
  @ApiProperty({ enum: TrophyResult })
  result: TrophyResult;

  @ApiProperty({ type: RewardSummaryResponseDto, nullable: true })
  reward: RewardSummaryResponseDto | null;
}

export class FinishDeepCleaningResponseDto {
  @ApiProperty({ example: 8 })
  id: number;

  @ApiProperty()
  finishedAt: Date;

  @ApiProperty({ example: 2 })
  checkedCount: number;

  @ApiProperty({ example: 3 })
  totalCount: number;

  @ApiProperty({ type: DeepCleaningBossResponseDto })
  boss: DeepCleaningBossResponseDto;

  @ApiProperty({ type: DeepCleaningTrophyResponseDto })
  trophy: DeepCleaningTrophyResponseDto;
}

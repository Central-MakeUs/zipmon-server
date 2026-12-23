import { ApiProperty } from '@nestjs/swagger';
import { BossStatus } from 'src/bosses/const/boss-status.const';
import { BossCellsResponseDto } from 'src/bosses/dto/response/boss-cells-response.dto';
import { RewardSummaryResponseDto } from 'src/rewards/dto/response/reward-summary-response.dto';
import { SouvenirResult } from '../../const/souvenir-result.const';

export class CleaningBossResponseDto extends BossCellsResponseDto {
  @ApiProperty({ example: 2, description: '이 대청소가 줄인 칸' })
  reducedCells: number;

  @ApiProperty({ enum: [BossStatus.ACTIVE, BossStatus.DEFEATED] })
  status: BossStatus;
}

export class CleaningSouvenirResponseDto {
  @ApiProperty({ enum: SouvenirResult })
  result: SouvenirResult;

  @ApiProperty({ type: RewardSummaryResponseDto, nullable: true })
  reward: RewardSummaryResponseDto | null;
}

export class FinishCleaningResponseDto {
  @ApiProperty({ example: 8 })
  id: number;

  @ApiProperty()
  finishedAt: Date;

  @ApiProperty({ example: 2 })
  checkedCount: number;

  @ApiProperty({ example: 3 })
  totalCount: number;

  @ApiProperty({ type: CleaningBossResponseDto })
  boss: CleaningBossResponseDto;

  @ApiProperty({ type: CleaningSouvenirResponseDto })
  souvenir: CleaningSouvenirResponseDto;
}

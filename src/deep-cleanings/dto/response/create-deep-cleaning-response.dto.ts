import { ApiProperty } from '@nestjs/swagger';
import { BossRecordEffectResponseDto } from 'src/bosses/dto/response/boss-record-effect-response.dto';
import { RecordPlantResponseDto } from 'src/records/dto/response/record-plant-response.dto';
import { RewardSummaryResponseDto } from 'src/rewards/dto/response/reward-summary-response.dto';
import { TrophyResult } from '../../const/trophy-result.const';

export class DeepCleaningBossResponseDto extends BossRecordEffectResponseDto {
  @ApiProperty({ example: 2, description: '이 대청소가 줄인 칸' })
  reducedCells: number;
}

export class DeepCleaningTrophyResponseDto {
  @ApiProperty({ enum: TrophyResult })
  result: TrophyResult;

  @ApiProperty({ type: RewardSummaryResponseDto, nullable: true })
  reward: RewardSummaryResponseDto | null;
}

export class CreateDeepCleaningResponseDto {
  @ApiProperty({ description: '이 계정의 첫 처치인지' })
  isFirstKill: boolean;

  @ApiProperty({ type: DeepCleaningBossResponseDto })
  boss: DeepCleaningBossResponseDto;

  @ApiProperty({ type: DeepCleaningTrophyResponseDto })
  trophy: DeepCleaningTrophyResponseDto;

  @ApiProperty({ type: RecordPlantResponseDto })
  plant: RecordPlantResponseDto;
}

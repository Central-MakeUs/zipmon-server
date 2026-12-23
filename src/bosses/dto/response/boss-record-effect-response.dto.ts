import { ApiProperty } from '@nestjs/swagger';
import { RewardSummaryResponseDto } from 'src/rewards/dto/response/reward-summary-response.dto';
import { BossCellsResponseDto } from './boss-cells-response.dto';

/** 처치 응답에 끼워 쓰는, 그 처치가 큰 몬스터에 준 변화. */
export class BossRecordEffectResponseDto extends BossCellsResponseDto {
  @ApiProperty({ example: 1, description: '이번에 줄인 칸. 0 또는 1' })
  reducedCells: number;

  @ApiProperty({ description: '이번 처치로 재웠는지' })
  isDefeatedNow: boolean;

  @ApiProperty({ type: RewardSummaryResponseDto, nullable: true })
  reward: RewardSummaryResponseDto | null;
}

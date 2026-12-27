import { ApiProperty } from '@nestjs/swagger';
import { RewardSummaryResponseDto } from 'src/rewards/dto/response/reward-summary-response.dto';
import { BossStatus } from '../../const/boss-status.const';
import { BossCellsResponseDto } from './boss-cells-response.dto';

export class BossRewardResponseDto extends RewardSummaryResponseDto {
  @ApiProperty()
  earnedAt: Date;
}

export class CurrentBossResponseDto extends BossCellsResponseDto {
  @ApiProperty({ example: '2026-12-21' })
  weekStart: string;

  @ApiProperty({ example: '2026-12-27' })
  weekEnd: string;

  @ApiProperty({ enum: [BossStatus.ACTIVE, BossStatus.DEFEATED] })
  status: BossStatus;

  @ApiProperty({ example: 3, description: '오늘 더 줄일 수 있는 칸' })
  todayRemainingCells: number;

  @ApiProperty({ type: Date, nullable: true })
  defeatedAt: Date | null;

  @ApiProperty({ type: BossRewardResponseDto, nullable: true })
  reward: BossRewardResponseDto | null;
}

export class GetCurrentBossResponseDto {
  @ApiProperty({
    type: CurrentBossResponseDto,
    nullable: true,
    description: '온보딩을 끝낸 주에는 null. 다음 월요일에 처음 나온다',
  })
  boss: CurrentBossResponseDto | null;
}

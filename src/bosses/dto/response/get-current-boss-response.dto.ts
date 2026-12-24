import { ApiProperty } from '@nestjs/swagger';
import { ChoreRecordSource } from 'src/chores/const/chore-record-source.const';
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

export class BossRecordResponseDto {
  @ApiProperty({ example: 120 })
  id: number;

  @ApiProperty({ example: 31 })
  choreId: number;

  @ApiProperty({ example: '변기 청소' })
  choreName: string;

  @ApiProperty({ example: 'bath_toilet' })
  zoneCode: string;

  @ApiProperty({ enum: ChoreRecordSource })
  source: ChoreRecordSource;

  @ApiProperty()
  doneAt: Date;

  @ApiProperty({ example: '2026-12-23' })
  doneOn: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 1,
    description: '이 집안일이 채운 칸의 번호(1부터). 칸을 못 채웠으면 null',
  })
  cellNo: number | null;
}

export class LastWeekBossResponseDto {
  @ApiProperty({ example: '2026-12-14' })
  weekStart: string;

  @ApiProperty({ example: 10 })
  totalCells: number;

  @ApiProperty({ example: 6 })
  reducedCells: number;

  @ApiProperty({ example: 7 })
  doneCount: number;

  @ApiProperty({ type: [String], example: ['2026-12-14', '2026-12-16'] })
  activeDates: string[];
}

export class GetCurrentBossResponseDto {
  @ApiProperty({ type: CurrentBossResponseDto })
  boss: CurrentBossResponseDto;

  @ApiProperty({ type: [BossRecordResponseDto] })
  records: BossRecordResponseDto[];

  @ApiProperty({
    type: LastWeekBossResponseDto,
    nullable: true,
    description: '지난주에 못 재웠을 때만 값이 있다',
  })
  lastWeek: LastWeekBossResponseDto | null;
}

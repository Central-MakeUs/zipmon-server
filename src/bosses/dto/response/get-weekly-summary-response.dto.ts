import { ApiProperty } from '@nestjs/swagger';

export class TopChoreResponseDto {
  @ApiProperty({ example: 31 })
  choreId: number;

  @ApiProperty({ example: '변기 청소' })
  name: string;

  @ApiProperty({ example: 2 })
  count: number;
}

export class WeekBossResponseDto {
  @ApiProperty({ example: 15 })
  totalCells: number;

  @ApiProperty({ example: 7, description: '채운 칸' })
  filledCells: number;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: '못 재웠으면 null',
  })
  defeatedAt: Date | null;
}

export class GetWeeklySummaryResponseDto {
  @ApiProperty({ example: '2026-12-21' })
  weekStart: string;

  @ApiProperty({ example: '2026-12-27' })
  weekEnd: string;

  @ApiProperty({ example: 12 })
  doneCount: number;

  @ApiProperty({ type: [String], example: ['2026-12-21', '2026-12-23'] })
  activeDates: string[];

  @ApiProperty({ type: [TopChoreResponseDto] })
  topChores: TopChoreResponseDto[];

  @ApiProperty({ example: 4, description: '나머지 집안일의 가짓수' })
  otherChoreCount: number;

  @ApiProperty({ example: 5, description: '나머지 집안일을 한 횟수' })
  otherCount: number;

  @ApiProperty({
    type: WeekBossResponseDto,
    nullable: true,
    description: '그 주에 큰 몬스터가 없었으면 null',
  })
  boss: WeekBossResponseDto | null;
}

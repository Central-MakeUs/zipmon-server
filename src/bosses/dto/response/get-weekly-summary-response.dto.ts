import { ApiProperty } from '@nestjs/swagger';

export class TopChoreResponseDto {
  @ApiProperty({ example: 31 })
  choreId: number;

  @ApiProperty({ example: '변기 청소' })
  name: string;

  @ApiProperty({ example: 2 })
  count: number;
}

export class DefeatedBossResponseDto {
  @ApiProperty({ example: 10 })
  totalCells: number;

  @ApiProperty()
  defeatedAt: Date;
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

  @ApiProperty({ example: 3 })
  otherCount: number;

  @ApiProperty({
    type: DefeatedBossResponseDto,
    nullable: true,
    description: '그 주에 재웠을 때만 값이 있다',
  })
  boss: DefeatedBossResponseDto | null;
}

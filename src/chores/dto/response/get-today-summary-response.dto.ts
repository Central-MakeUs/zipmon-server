import { ApiProperty } from '@nestjs/swagger';

export class TodaySectionResponseDto {
  @ApiProperty({ example: 'bath' })
  sectionCode: string;

  @ApiProperty({ example: 1 })
  todoCount: number;

  @ApiProperty({ example: 9 })
  estimatedMinutes: number;
}

export class NextWakeResponseDto {
  @ApiProperty({ example: 45 })
  id: number;

  @ApiProperty({ example: '책상 닦기' })
  name: string;

  @ApiProperty({ example: 'living_desk' })
  zoneCode: string;

  @ApiProperty({ example: '2026-12-24' })
  wakeOn: string;

  @ApiProperty({ example: 5 })
  estimatedMinutes: number;
}

export class GetTodaySummaryResponseDto {
  @ApiProperty({ example: 1 })
  todoCount: number;

  @ApiProperty({ type: [TodaySectionResponseDto] })
  sections: TodaySectionResponseDto[];

  @ApiProperty({
    type: NextWakeResponseDto,
    nullable: true,
    description: '깨어 있는 집안일이 없을 때만 값이 있다',
  })
  nextWake: NextWakeResponseDto | null;
}

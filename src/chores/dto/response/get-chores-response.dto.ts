import { ApiProperty } from '@nestjs/swagger';
import { EstimateBasis } from '../../const/chore-estimate.const';
import { ChoreStatus } from '../../const/chore-status.const';

export class ChoreResponseDto {
  @ApiProperty({ example: 31 })
  id: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: '직접 추가한 집안일은 null',
  })
  templateId: number | null;

  @ApiProperty({ example: '변기 청소' })
  name: string;

  @ApiProperty({ example: 'bath_toilet' })
  zoneCode: string;

  @ApiProperty({ enum: ChoreStatus })
  status: ChoreStatus;

  @ApiProperty({ example: 0 })
  overdueDays: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 7,
    description: '빨래 개기처럼 주기가 없으면 null',
  })
  cycleDays: number | null;

  @ApiProperty({ type: Date, nullable: true })
  lastDoneAt: Date | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2026-12-30',
    description: '빨래 개기가 널기를 기다리는 동안은 null',
  })
  nextAppearOn: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-26' })
  snoozedUntil: string | null;

  @ApiProperty({ example: 10 })
  baseMinutes: number;

  @ApiProperty({ example: 9 })
  estimatedMinutes: number;

  @ApiProperty({ enum: EstimateBasis })
  estimateBasis: EstimateBasis;

  @ApiProperty()
  isDoneToday: boolean;
}

export class GetChoresResponseDto {
  @ApiProperty({ type: [ChoreResponseDto] })
  chores: ChoreResponseDto[];
}

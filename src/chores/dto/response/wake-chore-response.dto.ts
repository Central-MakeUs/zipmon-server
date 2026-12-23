import { ApiProperty } from '@nestjs/swagger';
import { EstimateBasis } from '../../const/chore-estimate.const';
import { ChoreStatus } from '../../const/chore-status.const';

/** 오늘의 집안일(`GET /chores/today`) 목록의 한 개와 같은 모양이다. */
export class WakeChoreResponseDto {
  @ApiProperty({ example: 31 })
  id: number;

  @ApiProperty({ example: '변기 청소' })
  name: string;

  @ApiProperty({ example: 'bath_toilet' })
  zoneCode: string;

  @ApiProperty({ enum: ChoreStatus })
  status: ChoreStatus;

  @ApiProperty({ example: 2 })
  overdueDays: number;

  @ApiProperty({ example: 9 })
  estimatedMinutes: number;

  @ApiProperty({ enum: EstimateBasis })
  estimateBasis: EstimateBasis;

  @ApiProperty({ type: Number, nullable: true, example: 540 })
  lastDurationSec: number | null;

  @ApiProperty({ type: [String] })
  steps: string[];
}

import { ApiProperty } from '@nestjs/swagger';
import { ChoreRecordSource } from '../../const/chore-record-source.const';
import { ChoreResponseDto } from './get-chores-response.dto';

export class RecentRecordResponseDto {
  @ApiProperty({ example: 120 })
  id: number;

  @ApiProperty()
  doneAt: Date;

  @ApiProperty({ enum: ChoreRecordSource })
  source: ChoreRecordSource;

  @ApiProperty({ type: Number, nullable: true, example: 540 })
  durationSec: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: '바로 앞 기록에서 며칠 만인지. 첫 기록이면 null',
  })
  daysSincePrevious: number | null;
}

export class GetChoreDetailResponseDto extends ChoreResponseDto {
  @ApiProperty({ type: Number, nullable: true, example: 540 })
  lastDurationSec: number | null;

  @ApiProperty({ type: [String] })
  steps: string[];

  @ApiProperty({ type: [RecentRecordResponseDto] })
  recentRecords: RecentRecordResponseDto[];
}

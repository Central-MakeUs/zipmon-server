import { ApiProperty } from '@nestjs/swagger';

export class RecordResponseDto {
  @ApiProperty({ example: 120 })
  id: number;

  @ApiProperty({ example: 31 })
  choreId: number;

  @ApiProperty({ example: '변기 청소' })
  choreName: string;

  @ApiProperty({ example: 'bath_toilet' })
  zoneCode: string;

  @ApiProperty()
  doneAt: Date;

  @ApiProperty({ example: '2026-12-23' })
  doneOn: string;

  @ApiProperty({ type: Number, nullable: true, example: 540 })
  durationSec: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2026-12-30',
    description: '삭제한 집안일의 가장 최근 기록이면 null',
  })
  nextAppearOn: string | null;
}

export class GetRecordsResponseDto {
  @ApiProperty({ type: [RecordResponseDto] })
  records: RecordResponseDto[];
}

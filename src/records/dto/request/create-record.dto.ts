import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsUUID, Max, Min, ValidateIf } from 'class-validator';
import { ChoreRecordSource } from 'src/chores/const/chore-record-source.const';
import { PG_INT_MAX } from 'src/common/const/pg-int.const';
import { RECORDS_MESSAGE } from '../../const/records-message.const';

/** `deep_cleaning` 은 대청소 체크로만 남긴다. */
const REQUEST_SOURCES = [
  ChoreRecordSource.TIMER,
  ChoreRecordSource.ALREADY_DONE,
];

export class CreateRecordDto {
  @ApiProperty({ description: '처치마다 새로 만드는 UUID' })
  @IsUUID(undefined, { message: RECORDS_MESSAGE.INVALID_REQUEST_ID })
  requestId: string;

  @ApiProperty({ enum: REQUEST_SOURCES })
  @IsIn(REQUEST_SOURCES, { message: RECORDS_MESSAGE.INVALID_SOURCE })
  source: ChoreRecordSource;

  @ApiPropertyOptional({ description: '걸린 시간(초). timer 일 때만 보낸다' })
  @ValidateIf(
    (body: CreateRecordDto) =>
      body.source === ChoreRecordSource.TIMER || body.durationSec != null,
  )
  @IsInt({ message: RECORDS_MESSAGE.INVALID_DURATION })
  @Min(1, { message: RECORDS_MESSAGE.INVALID_DURATION })
  @Max(PG_INT_MAX, { message: RECORDS_MESSAGE.INVALID_DURATION })
  durationSec?: number;
}

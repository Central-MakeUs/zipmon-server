import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';
import { RECORDS_MESSAGE } from '../../const/records-message.const';

export class GetRecordsQueryDto {
  @ApiProperty({ example: '2026-12' })
  @Matches(/^20\d{2}-(0[1-9]|1[0-2])$/, {
    message: RECORDS_MESSAGE.INVALID_MONTH,
  })
  month: string;
}

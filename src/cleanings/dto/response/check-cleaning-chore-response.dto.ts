import { ApiProperty } from '@nestjs/swagger';
import { CreateRecordResponseDto } from 'src/records/dto/response/create-record-response.dto';
import { UncheckCleaningChoreResponseDto } from './uncheck-cleaning-chore-response.dto';

export class CheckCleaningChoreResponseDto extends UncheckCleaningChoreResponseDto {
  @ApiProperty({ type: CreateRecordResponseDto })
  record: CreateRecordResponseDto;
}

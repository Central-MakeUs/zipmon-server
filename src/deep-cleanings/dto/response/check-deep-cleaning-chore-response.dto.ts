import { ApiProperty } from '@nestjs/swagger';
import { CreateRecordResponseDto } from 'src/records/dto/response/create-record-response.dto';
import { UncheckDeepCleaningChoreResponseDto } from './uncheck-deep-cleaning-chore-response.dto';

export class CheckDeepCleaningChoreResponseDto extends UncheckDeepCleaningChoreResponseDto {
  @ApiProperty({ type: CreateRecordResponseDto })
  record: CreateRecordResponseDto;
}

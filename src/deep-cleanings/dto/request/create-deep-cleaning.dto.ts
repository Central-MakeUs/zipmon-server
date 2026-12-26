import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { PG_INT_MAX } from 'src/common/const/pg-int.const';
import { DEEP_CLEANINGS_MESSAGE } from '../../const/deep-cleanings-message.const';

const options = { message: DEEP_CLEANINGS_MESSAGE.INVALID_CHORE_IDS };
const eachOptions = { ...options, each: true };

export class CreateDeepCleaningDto {
  @ApiProperty({ type: [Number], example: [31, 45, 52] })
  @IsArray(options)
  @ArrayMinSize(1, options)
  @ArrayUnique(options)
  @IsInt(eachOptions)
  @Min(1, eachOptions)
  @Max(PG_INT_MAX, eachOptions)
  choreIds: number[];

  /** 시간대가 없는 시각은 서버 시간대로 읽히므로 받지 않는다. */
  @ApiPropertyOptional({ description: 'ISO 8601. 빼면 바로 시작한다' })
  @IsOptional()
  @Matches(
    /^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/,
    { message: DEEP_CLEANINGS_MESSAGE.INVALID_SCHEDULED_AT },
  )
  scheduledAt?: string;
}

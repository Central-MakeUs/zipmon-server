import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsInt, Max, Min } from 'class-validator';
import { PG_INT_MAX } from 'src/common/const/pg-int.const';
import { CHORES_MESSAGE } from '../../const/chores-message.const';

const options = { message: CHORES_MESSAGE.INVALID_TEMPLATE_IDS };
const eachOptions = { ...options, each: true };

export class UpdateChoreSelectionDto {
  @ApiProperty({ type: [Number], example: [3, 12, 31] })
  @IsArray(options)
  @ArrayUnique(options)
  @IsInt(eachOptions)
  @Min(1, eachOptions)
  @Max(PG_INT_MAX, eachOptions)
  templateIds: number[];
}

import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { PG_INT_MAX } from 'src/common/const/pg-int.const';
import { DEEP_CLEANINGS_MESSAGE } from '../../const/deep-cleanings-message.const';

const options = { message: DEEP_CLEANINGS_MESSAGE.INVALID_CHORE_IDS };
const eachOptions = { ...options, each: true };
const doneOptions = { message: DEEP_CLEANINGS_MESSAGE.INVALID_DONE_CHORE_IDS };
const eachDoneOptions = { ...doneOptions, each: true };

export class CreateDeepCleaningDto {
  @ApiProperty({ description: '대청소마다 새로 만드는 UUID' })
  @IsUUID(undefined, { message: DEEP_CLEANINGS_MESSAGE.INVALID_REQUEST_ID })
  requestId: string;

  @ApiProperty({
    type: [Number],
    example: [31, 45, 52],
    description:
      '시작할 때 체크리스트에 있던 집안일 전부. 도중에 뺀 것도 넣는다',
  })
  @IsArray(options)
  @ArrayMinSize(1, options)
  @ArrayUnique(options)
  @IsInt(eachOptions)
  @Min(1, eachOptions)
  @Max(PG_INT_MAX, eachOptions)
  choreIds: number[];

  @ApiProperty({
    type: [Number],
    example: [31, 45],
    description: '그중 끝낸 집안일',
  })
  @IsArray(doneOptions)
  @ArrayMinSize(1, doneOptions)
  @ArrayUnique(doneOptions)
  @IsInt(eachDoneOptions)
  @Min(1, eachDoneOptions)
  @Max(PG_INT_MAX, eachDoneOptions)
  doneChoreIds: number[];
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import {
  BASE_MINUTES_MAX,
  BASE_MINUTES_MIN,
  CHORE_NAME_MAX_LENGTH,
  CHORE_STEP_MAX_LENGTH,
  CHORE_STEPS_MAX,
  CYCLE_DAYS_MAX,
  CYCLE_DAYS_MIN,
} from '../../const/chore.const';
import { CHORES_MESSAGE } from '../../const/chores-message.const';
import { trimText, trimTexts } from '../../utils/trim-text';

export class UpdateChoreDto {
  @ApiPropertyOptional({ description: '1~30자' })
  @Transform(trimText)
  @IsOptional()
  @IsString({ message: CHORES_MESSAGE.INVALID_NAME })
  @Length(1, CHORE_NAME_MAX_LENGTH, { message: CHORES_MESSAGE.INVALID_NAME })
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: CHORES_MESSAGE.INVALID_ZONE })
  @IsNotEmpty({ message: CHORES_MESSAGE.INVALID_ZONE })
  zoneCode?: string;

  @ApiPropertyOptional({ description: '1~90' })
  @IsOptional()
  @IsInt({ message: CHORES_MESSAGE.INVALID_CYCLE_DAYS })
  @Min(CYCLE_DAYS_MIN, { message: CHORES_MESSAGE.INVALID_CYCLE_DAYS })
  @Max(CYCLE_DAYS_MAX, { message: CHORES_MESSAGE.INVALID_CYCLE_DAYS })
  cycleDays?: number;

  @ApiPropertyOptional({ description: '1~180' })
  @IsOptional()
  @IsInt({ message: CHORES_MESSAGE.INVALID_BASE_MINUTES })
  @Min(BASE_MINUTES_MIN, { message: CHORES_MESSAGE.INVALID_BASE_MINUTES })
  @Max(BASE_MINUTES_MAX, { message: CHORES_MESSAGE.INVALID_BASE_MINUTES })
  baseMinutes?: number;

  @ApiPropertyOptional({
    type: [String],
    description: '직접 추가한 집안일만. 전체를 바꾼다',
  })
  @Transform(trimTexts)
  @IsOptional()
  @IsArray({ message: CHORES_MESSAGE.INVALID_STEPS })
  @ArrayMaxSize(CHORE_STEPS_MAX, { message: CHORES_MESSAGE.INVALID_STEPS })
  @Length(1, CHORE_STEP_MAX_LENGTH, {
    each: true,
    message: CHORES_MESSAGE.INVALID_STEPS,
  })
  steps?: string[];
}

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
  ValidateIf,
} from 'class-validator';
import { PG_INT_MAX } from 'src/common/const/pg-int.const';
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

/** 직접 추가하면 반드시 있어야 하고, 추천에서 추가하면 빼도 된다. */
const RequiredForCustom = () =>
  ValidateIf(
    (body: CreateChoreDto, value: unknown) =>
      body.templateId == null || value != null,
  );

export class CreateChoreDto {
  @ApiPropertyOptional({ description: '추천에서 추가할 때만 보낸다' })
  @IsOptional()
  @IsInt({ message: CHORES_MESSAGE.INVALID_TEMPLATE_IDS })
  @Min(1, { message: CHORES_MESSAGE.INVALID_TEMPLATE_IDS })
  @Max(PG_INT_MAX, { message: CHORES_MESSAGE.INVALID_TEMPLATE_IDS })
  templateId?: number;

  @ApiPropertyOptional({ description: '직접 추가할 때 필수. 1~30자' })
  @Transform(trimText)
  @RequiredForCustom()
  @IsString({ message: CHORES_MESSAGE.INVALID_NAME })
  @Length(1, CHORE_NAME_MAX_LENGTH, { message: CHORES_MESSAGE.INVALID_NAME })
  name?: string;

  @ApiPropertyOptional({ description: '직접 추가할 때 필수' })
  @RequiredForCustom()
  @IsString({ message: CHORES_MESSAGE.INVALID_ZONE })
  @IsNotEmpty({ message: CHORES_MESSAGE.INVALID_ZONE })
  zoneCode?: string;

  @ApiPropertyOptional({ description: '직접 추가할 때 필수. 1~90' })
  @RequiredForCustom()
  @IsInt({ message: CHORES_MESSAGE.INVALID_CYCLE_DAYS })
  @Min(CYCLE_DAYS_MIN, { message: CHORES_MESSAGE.INVALID_CYCLE_DAYS })
  @Max(CYCLE_DAYS_MAX, { message: CHORES_MESSAGE.INVALID_CYCLE_DAYS })
  cycleDays?: number;

  @ApiPropertyOptional({ description: '1~180. 직접 추가할 때 빼면 10' })
  @IsOptional()
  @IsInt({ message: CHORES_MESSAGE.INVALID_BASE_MINUTES })
  @Min(BASE_MINUTES_MIN, { message: CHORES_MESSAGE.INVALID_BASE_MINUTES })
  @Max(BASE_MINUTES_MAX, { message: CHORES_MESSAGE.INVALID_BASE_MINUTES })
  baseMinutes?: number;

  @ApiPropertyOptional({
    type: [String],
    description: '직접 추가할 때만. 0~5개, 한 줄 50자까지',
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

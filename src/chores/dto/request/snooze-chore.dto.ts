import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { SNOOZE_DAYS } from '../../const/chore.const';
import { CHORES_MESSAGE } from '../../const/chores-message.const';

export class SnoozeChoreDto {
  @ApiProperty({ enum: SNOOZE_DAYS })
  @IsIn(SNOOZE_DAYS, { message: CHORES_MESSAGE.INVALID_SNOOZE_DAYS })
  days: number;
}

import { ApiProperty } from '@nestjs/swagger';
import { DeepCleaningStatus } from '../../const/deep-cleaning-status.const';

export class DeepCleaningItemResponseDto {
  @ApiProperty({ example: 31 })
  choreId: number;

  @ApiProperty({ example: '변기 청소' })
  name: string;

  @ApiProperty({ example: 'bath_toilet' })
  zoneCode: string;

  @ApiProperty({ example: 10 })
  baseMinutes: number;

  @ApiProperty()
  isChecked: boolean;
}

export class GetDeepCleaningResponseDto {
  @ApiProperty({ example: 8 })
  id: number;

  @ApiProperty({ enum: DeepCleaningStatus })
  status: DeepCleaningStatus;

  @ApiProperty({ type: Date, nullable: true })
  scheduledAt: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  startedAt: Date | null;

  @ApiProperty({ example: 0 })
  checkedCount: number;

  @ApiProperty({ example: 3 })
  totalCount: number;

  @ApiProperty({ type: [DeepCleaningItemResponseDto] })
  items: DeepCleaningItemResponseDto[];
}

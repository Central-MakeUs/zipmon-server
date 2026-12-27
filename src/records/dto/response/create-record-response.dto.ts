import { ApiProperty } from '@nestjs/swagger';
import { BossRecordEffectResponseDto } from 'src/bosses/dto/response/boss-record-effect-response.dto';
import { EstimateBasis } from 'src/chores/const/chore-estimate.const';
import { RecordPlantResponseDto } from './record-plant-response.dto';

export class CreateRecordResponseDto {
  @ApiProperty({ example: 120 })
  recordId: number;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-30' })
  nextAppearOn: string | null;

  @ApiProperty({ example: 9 })
  nextEstimatedMinutes: number;

  @ApiProperty({ enum: EstimateBasis })
  nextEstimateBasis: EstimateBasis;

  @ApiProperty({ description: '이 계정의 첫 처치인지' })
  isFirstKill: boolean;

  @ApiProperty({ type: BossRecordEffectResponseDto })
  boss: BossRecordEffectResponseDto;

  @ApiProperty({ type: RecordPlantResponseDto })
  plant: RecordPlantResponseDto;
}

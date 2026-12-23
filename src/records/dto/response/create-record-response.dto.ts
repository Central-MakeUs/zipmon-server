import { ApiProperty } from '@nestjs/swagger';
import { BossRecordEffectResponseDto } from 'src/bosses/dto/response/boss-record-effect-response.dto';
import { EstimateBasis } from 'src/chores/const/chore-estimate.const';
import { PlantStage } from 'src/chores/const/plant.const';

export class RecordPlantResponseDto {
  @ApiProperty({ enum: PlantStage })
  stage: PlantStage;

  @ApiProperty({ description: '이번 처치로 자랐는지' })
  isStageUp: boolean;
}

export class CreateRecordResponseDto {
  @ApiProperty({ example: 120 })
  recordId: number;

  @ApiProperty({ example: 31 })
  choreId: number;

  @ApiProperty()
  doneAt: Date;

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

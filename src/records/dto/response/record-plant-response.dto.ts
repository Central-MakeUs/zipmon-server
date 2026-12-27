import { ApiProperty } from '@nestjs/swagger';
import { FLOWER_CODES, PlantStage } from 'src/chores/const/plant.const';

export class RecordPlantResponseDto {
  @ApiProperty({ enum: PlantStage })
  stage: PlantStage;

  @ApiProperty({
    type: String,
    enum: FLOWER_CODES,
    nullable: true,
    description: '봉오리와 꽃일 때만 값이 있다',
  })
  flowerCode: string | null;

  @ApiProperty({ description: '이번 처치나 대청소로 자랐는지' })
  isStageUp: boolean;
}

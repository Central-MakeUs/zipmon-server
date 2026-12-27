import { ApiProperty } from '@nestjs/swagger';
import { FLOWER_CODES, PlantStage } from '../../const/plant.const';

export class RoomPlantResponseDto {
  @ApiProperty({ enum: PlantStage })
  stage: PlantStage;

  @ApiProperty({
    type: String,
    enum: FLOWER_CODES,
    nullable: true,
    description: '봉오리와 꽃일 때만 값이 있다',
  })
  flowerCode: string | null;

  @ApiProperty({
    description: '마지막 처치에서 7일이 지나 고개를 숙였는지. 새싹과 봉오리만',
  })
  isWithered: boolean;
}

export class GetMyRoomResponseDto {
  @ApiProperty({ type: [String], example: ['living', 'kitchen', 'bath'] })
  sectionCodes: string[];

  @ApiProperty({ type: RoomPlantResponseDto })
  plant: RoomPlantResponseDto;
}

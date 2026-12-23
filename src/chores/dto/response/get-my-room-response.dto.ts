import { ApiProperty } from '@nestjs/swagger';
import { PlantStage } from '../../const/plant.const';

export class RoomPlantResponseDto {
  @ApiProperty({ enum: PlantStage })
  stage: PlantStage;

  @ApiProperty({ description: '마지막 처치에서 7일이 지났는지' })
  isWithered: boolean;
}

export class GetMyRoomResponseDto {
  @ApiProperty({ type: [String], example: ['living', 'kitchen', 'bath'] })
  sectionCodes: string[];

  @ApiProperty({ type: RoomPlantResponseDto })
  plant: RoomPlantResponseDto;
}

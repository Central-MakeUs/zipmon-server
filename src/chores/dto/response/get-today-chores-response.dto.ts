import { ApiProperty } from '@nestjs/swagger';
import { WakeChoreResponseDto } from './wake-chore-response.dto';

export class TodayZoneResponseDto {
  @ApiProperty({ example: 'bath_toilet' })
  zoneCode: string;

  @ApiProperty({ example: 1, description: '몬스터 머리 위 숫자' })
  awakeCount: number;

  @ApiProperty({ description: '3일 이상 밀린 집안일이 있음' })
  isGrown: boolean;

  @ApiProperty({ description: '깨어 있는 집안일이 모두 한 번도 안 한 것' })
  isNew: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'null 이면 구역 기본 자리',
  })
  standFurnitureCode: string | null;
}

export class GetTodayChoresResponseDto {
  @ApiProperty({ type: [TodayZoneResponseDto] })
  zones: TodayZoneResponseDto[];

  @ApiProperty({ type: [WakeChoreResponseDto] })
  chores: WakeChoreResponseDto[];
}

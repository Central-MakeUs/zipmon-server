import { ApiProperty } from '@nestjs/swagger';
import { WakeChoreResponseDto } from './wake-chore-response.dto';

export class TodaySectionResponseDto {
  @ApiProperty({ example: 'bath' })
  sectionCode: string;

  @ApiProperty()
  isAwake: boolean;

  @ApiProperty({ example: 1 })
  todoCount: number;

  @ApiProperty({ example: 9 })
  estimatedMinutes: number;
}

export class TodayZoneResponseDto {
  @ApiProperty({ example: 'bath_toilet' })
  zoneCode: string;

  @ApiProperty()
  isAwake: boolean;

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

export class NextWakeResponseDto {
  @ApiProperty({ example: 45 })
  id: number;

  @ApiProperty({ example: '책상 닦기' })
  name: string;

  @ApiProperty({ example: 'living_desk' })
  zoneCode: string;

  @ApiProperty({ example: '2026-12-24' })
  wakeOn: string;

  @ApiProperty({ example: 5 })
  estimatedMinutes: number;
}

export class GetTodayChoresResponseDto {
  @ApiProperty({ example: '2026-12-23' })
  date: string;

  @ApiProperty({ example: 1 })
  todoCount: number;

  @ApiProperty({ type: [TodaySectionResponseDto] })
  sections: TodaySectionResponseDto[];

  @ApiProperty({ type: [TodayZoneResponseDto] })
  zones: TodayZoneResponseDto[];

  @ApiProperty({ type: [WakeChoreResponseDto] })
  chores: WakeChoreResponseDto[];

  @ApiProperty({
    type: NextWakeResponseDto,
    nullable: true,
    description: '깨어 있는 집안일이 없을 때만 값이 있다',
  })
  nextWake: NextWakeResponseDto | null;
}

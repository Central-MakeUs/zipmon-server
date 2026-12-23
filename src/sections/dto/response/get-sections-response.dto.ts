import { ApiProperty } from '@nestjs/swagger';

export class MonsterTypeResponseDto {
  @ApiProperty({ example: 'bubble' })
  code: string;

  @ApiProperty({ example: '거품 몬스터' })
  name: string;
}

export class FurnitureResponseDto {
  @ApiProperty({ example: 'toilet' })
  code: string;

  @ApiProperty({ example: '변기' })
  name: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'null 이면 몬스터가 이 가구 앞에 서지 않는다',
  })
  standOrder: number | null;
}

export class ZoneResponseDto {
  @ApiProperty({ example: 'bath_toilet' })
  code: string;

  @ApiProperty({ example: '변기' })
  name: string;

  @ApiProperty({ example: 'aqua' })
  monsterColor: string;

  @ApiProperty({ example: 1 })
  sort: number;

  @ApiProperty({ type: [FurnitureResponseDto] })
  furniture: FurnitureResponseDto[];
}

export class SectionResponseDto {
  @ApiProperty({ example: 'bath' })
  code: string;

  @ApiProperty({ example: '화장실' })
  name: string;

  @ApiProperty({ example: 3 })
  sort: number;

  @ApiProperty({ type: MonsterTypeResponseDto })
  monsterType: MonsterTypeResponseDto;

  @ApiProperty({ type: [ZoneResponseDto] })
  zones: ZoneResponseDto[];
}

export class GetSectionsResponseDto {
  @ApiProperty({ type: [SectionResponseDto] })
  sections: SectionResponseDto[];
}

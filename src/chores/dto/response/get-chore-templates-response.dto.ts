import { ApiProperty } from '@nestjs/swagger';

export class ChoreTemplateResponseDto {
  @ApiProperty({ example: 31 })
  id: number;

  @ApiProperty({ example: '변기 청소' })
  name: string;

  @ApiProperty({ example: 'bath_toilet' })
  zoneCode: string;

  @ApiProperty({ type: String, nullable: true, example: 'toilet' })
  furnitureCode: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 7,
    description:
      'null 이면 followsTemplateId 의 집안일을 끝낸 다음 날 나타난다',
  })
  cycleDays: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description: '먼저 끝내야 하는 기본 집안일. 그것을 고르면 함께 선택된다',
  })
  followsTemplateId: number | null;

  @ApiProperty({ example: 10 })
  baseMinutes: number;

  @ApiProperty({ type: [String] })
  steps: string[];

  @ApiProperty({ example: 1 })
  sort: number;
}

export class GetChoreTemplatesResponseDto {
  @ApiProperty({ type: [ChoreTemplateResponseDto] })
  choreTemplates: ChoreTemplateResponseDto[];
}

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

  @ApiProperty({ example: 7 })
  cycleDays: number;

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

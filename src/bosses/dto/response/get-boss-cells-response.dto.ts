import { ApiProperty } from '@nestjs/swagger';

export class FilledCellResponseDto {
  @ApiProperty({ example: 1, description: '칸 번호. 1부터' })
  cellNo: number;

  @ApiProperty({ example: '설거지' })
  choreName: string;

  @ApiProperty({ example: '2026-12-21' })
  doneOn: string;
}

export class GetBossCellsResponseDto {
  @ApiProperty({ example: '2026-12-21' })
  weekStart: string;

  @ApiProperty({ example: '2026-12-27' })
  weekEnd: string;

  @ApiProperty({
    type: [FilledCellResponseDto],
    description: '채운 칸만. 번호순',
  })
  cells: FilledCellResponseDto[];
}

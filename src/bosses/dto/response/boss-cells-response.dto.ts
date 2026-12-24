import { ApiProperty } from '@nestjs/swagger';

/** 큰 몬스터·대청소 응답에 끼워 쓰는 이번 주 큰 몬스터의 칸. */
export class BossCellsResponseDto {
  @ApiProperty({ example: 4 })
  remainingCells: number;

  @ApiProperty({ example: 10 })
  totalCells: number;
}

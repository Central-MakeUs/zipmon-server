import { ApiProperty } from '@nestjs/swagger';

export class UncheckCleaningChoreResponseDto {
  @ApiProperty({ example: 0 })
  checkedCount: number;

  @ApiProperty({ example: 3 })
  totalCount: number;
}

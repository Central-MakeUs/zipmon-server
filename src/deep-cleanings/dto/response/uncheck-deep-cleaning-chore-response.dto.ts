import { ApiProperty } from '@nestjs/swagger';

export class UncheckDeepCleaningChoreResponseDto {
  @ApiProperty({ example: 0 })
  checkedCount: number;

  @ApiProperty({ example: 3 })
  totalCount: number;
}

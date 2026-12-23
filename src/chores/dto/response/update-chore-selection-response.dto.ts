import { ApiProperty } from '@nestjs/swagger';

export class UpdateChoreSelectionResponseDto {
  @ApiProperty({ example: 4, description: '직접 추가한 것까지 합친 수' })
  choreCount: number;

  @ApiProperty()
  isOnboarded: boolean;
}

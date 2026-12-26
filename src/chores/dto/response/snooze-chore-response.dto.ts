import { ApiProperty } from '@nestjs/swagger';

export class SnoozeChoreResponseDto {
  @ApiProperty({ example: 31 })
  id: number;

  @ApiProperty({ example: '2026-12-26' })
  snoozedUntil: string;
}

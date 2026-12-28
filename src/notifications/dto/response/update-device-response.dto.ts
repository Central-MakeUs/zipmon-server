import { ApiProperty } from '@nestjs/swagger';

export class UpdateDeviceResponseDto {
  @ApiProperty({ example: 7 })
  id: number;

  @ApiProperty()
  isPushOn: boolean;
}

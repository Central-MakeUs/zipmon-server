import { ApiProperty } from '@nestjs/swagger';

export class RegisterDeviceResponseDto {
  @ApiProperty({ example: 7 })
  id: number;

  @ApiProperty()
  isPushOn: boolean;
}

import { ApiProperty } from '@nestjs/swagger';
import { NicknameUnavailableReason } from '../../const/profile.const';

export class GetNicknameAvailabilityResponseDto {
  @ApiProperty()
  isAvailable: boolean;

  @ApiProperty({ enum: NicknameUnavailableReason, nullable: true })
  reason: NicknameUnavailableReason | null;
}

import { ApiProperty } from '@nestjs/swagger';

export class GetMyProfileResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: '아직 정하지 않았으면 null',
  })
  nickname: string | null;

  @ApiProperty({ example: 3 })
  avatarNo: number;

  @ApiProperty({ example: 'Asia/Seoul' })
  timezone: string;

  @ApiProperty()
  isOnboarded: boolean;

  @ApiProperty()
  hasFirstKill: boolean;
}

import { ApiProperty } from '@nestjs/swagger';

/** 처치·대청소 응답에 끼워 쓰는 기념품. */
export class RewardSummaryResponseDto {
  @ApiProperty({ example: 'small_trophy' })
  code: string;

  @ApiProperty({ example: '작은 트로피' })
  name: string;
}

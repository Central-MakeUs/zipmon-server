import { ApiProperty } from '@nestjs/swagger';
import { BossCellsResponseDto } from 'src/bosses/dto/response/boss-cells-response.dto';

export class DeleteRecordResponseDto {
  @ApiProperty({ example: 31 })
  choreId: number;

  @ApiProperty({ type: Date, nullable: true })
  lastDoneAt: Date | null;

  @ApiProperty({ example: '2026-12-23' })
  nextAppearOn: string;

  @ApiProperty({ type: BossCellsResponseDto })
  boss: BossCellsResponseDto;
}

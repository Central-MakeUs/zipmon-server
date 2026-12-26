import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class GetTodayChoresQueryDto {
  @ApiPropertyOptional({
    example: 'living',
    description: '이 섹션의 것만. 빼면 모든 섹션',
  })
  @IsOptional()
  @IsString()
  sectionCode?: string;
}

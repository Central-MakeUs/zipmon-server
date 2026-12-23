import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetChoreTemplatesResponseDto } from './dto/response/get-chore-templates-response.dto';
import { ChoresService } from './services/chores.service';

@ApiTags('Chores API')
@Controller('api/v1/chore-templates')
export class ChoreTemplatesController {
  constructor(private readonly choresService: ChoresService) {}

  @ApiOperation({ summary: '기본 집안일 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetChoreTemplatesResponseDto,
  })
  @ApiResponse({
    status: 304,
    description: '바뀌지 않음 — 저장해 둔 것을 쓴다',
  })
  @Header('Cache-Control', 'no-cache')
  @Get()
  getChoreTemplates(): Promise<GetChoreTemplatesResponseDto> {
    return this.choresService.findChoreTemplates();
  }
}

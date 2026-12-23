import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { GetSectionsResponseDto } from './dto/response/get-sections-response.dto';
import { SectionsService } from './sections.service';

@ApiTags('Sections API')
@Controller('api/v1/sections')
export class SectionsController {
  constructor(private readonly sectionsService: SectionsService) {}

  /** ETag 와 304 는 Express 가 만든다. `no-cache` 는 "저장해도 되지만 매번 물어보라"는 뜻이다. */
  @ApiOperation({ summary: '섹션·구역·가구 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetSectionsResponseDto,
  })
  @ApiResponse({
    status: 304,
    description: '바뀌지 않음 — 저장해 둔 것을 쓴다',
  })
  @Header('Cache-Control', 'no-cache')
  @Get()
  getSections(): Promise<GetSectionsResponseDto> {
    return this.sectionsService.findSections();
  }
}

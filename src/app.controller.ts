import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { AppService } from './app.service';

@ApiTags('Health API')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @ApiOperation({ summary: '헬스 체크 API' })
  @ApiResponse({ status: 200, description: 'DB 정상' })
  @ApiResponse({
    status: 503,
    description: 'DB 연결 실패 — 본문에 컴포넌트별 상태',
  })
  @Get('health')
  async getHealth(@Res({ passthrough: true }) res: Response) {
    const body = await this.appService.checkHealth();
    if (body.status !== 'ok') {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return body;
  }
}

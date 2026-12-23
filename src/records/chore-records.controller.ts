import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { ParsePgIntPipe } from 'src/common/pipes/parse-pg-int.pipe';
import { CreateRecordDto } from './dto/request/create-record.dto';
import { CreateRecordResponseDto } from './dto/response/create-record-response.dto';
import { RecordsService } from './records.service';

/** 경로는 집안일 아래지만 큰 몬스터·기념품까지 함께 바꾸므로 여기에 둔다. */
@ApiTags('Records API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/chores')
export class ChoreRecordsController {
  constructor(private readonly recordsService: RecordsService) {}

  /** 같은 `requestId` 가 다시 와서 새로 만들지 않았을 때도 201 이다. */
  @ApiOperation({ summary: '처치 기록 API' })
  @ApiResponse({
    status: 201,
    description: '성공',
    type: CreateRecordResponseDto,
  })
  @Post(':id/records')
  createRecord(
    @Param('id', ParsePgIntPipe) id: number,
    @Body() body: CreateRecordDto,
    @UserId() userId: number,
  ): Promise<CreateRecordResponseDto> {
    return this.recordsService.createRecord(id, body, userId);
  }
}

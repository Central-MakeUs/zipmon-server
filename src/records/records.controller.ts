import {
  Controller,
  Delete,
  Get,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { ParsePgIntPipe } from 'src/common/pipes/parse-pg-int.pipe';
import { GetRecordsQueryDto } from './dto/request/get-records-query.dto';
import { DeleteRecordResponseDto } from './dto/response/delete-record-response.dto';
import { GetRecordsResponseDto } from './dto/response/get-records-response.dto';
import { RecordsService } from './records.service';

@ApiTags('Records API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/records')
export class RecordsController {
  constructor(private readonly recordsService: RecordsService) {}

  @ApiOperation({ summary: '한 달 기록 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetRecordsResponseDto,
  })
  @Get()
  getRecords(
    @Query() query: GetRecordsQueryDto,
    @UserId() userId: number,
  ): Promise<GetRecordsResponseDto> {
    return this.recordsService.findRecords(query.month, userId);
  }

  @ApiOperation({ summary: '처치 되돌리기 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: DeleteRecordResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: '가장 최근 기록이 아니거나 대청소에서 만든 기록',
  })
  @Delete(':id')
  deleteRecord(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<DeleteRecordResponseDto> {
    return this.recordsService.deleteRecord(id, userId);
  }
}

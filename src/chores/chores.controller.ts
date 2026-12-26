import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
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
import { CreateChoreDto } from './dto/request/create-chore.dto';
import { GetTodayChoresQueryDto } from './dto/request/get-today-chores-query.dto';
import { SnoozeChoreDto } from './dto/request/snooze-chore.dto';
import { UpdateChoreSelectionDto } from './dto/request/update-chore-selection.dto';
import { UpdateChoreDto } from './dto/request/update-chore.dto';
import { GetChoreDetailResponseDto } from './dto/response/get-chore-detail-response.dto';
import { GetChoresResponseDto } from './dto/response/get-chores-response.dto';
import { GetTodayChoresResponseDto } from './dto/response/get-today-chores-response.dto';
import { GetTodaySummaryResponseDto } from './dto/response/get-today-summary-response.dto';
import { SnoozeChoreResponseDto } from './dto/response/snooze-chore-response.dto';
import { UpdateChoreSelectionResponseDto } from './dto/response/update-chore-selection-response.dto';
import { WakeChoreResponseDto } from './dto/response/wake-chore-response.dto';
import { ChoreSelectionService } from './services/chore-selection.service';
import { ChoresService } from './services/chores.service';
import { TodayChoresService } from './services/today-chores.service';

@ApiTags('Chores API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/chores')
export class ChoresController {
  constructor(
    private readonly choresService: ChoresService,
    private readonly choreSelectionService: ChoreSelectionService,
    private readonly todayChoresService: TodayChoresService,
  ) {}

  @ApiOperation({ summary: '오늘의 집안일 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetTodayChoresResponseDto,
  })
  @Header('Cache-Control', 'no-store')
  @Get('today')
  getTodayChores(
    @Query() query: GetTodayChoresQueryDto,
    @UserId() userId: number,
  ): Promise<GetTodayChoresResponseDto> {
    return this.todayChoresService.getTodayChores(query.sectionCode, userId);
  }

  @ApiOperation({ summary: '오늘의 집안일 요약 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetTodaySummaryResponseDto,
  })
  @Header('Cache-Control', 'no-store')
  @Get('today/summary')
  getTodaySummary(
    @UserId() userId: number,
  ): Promise<GetTodaySummaryResponseDto> {
    return this.todayChoresService.getTodaySummary(userId);
  }

  @ApiOperation({ summary: '기본 집안일 고르기 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: UpdateChoreSelectionResponseDto,
  })
  @Put('selection')
  updateChoreSelection(
    @Body() body: UpdateChoreSelectionDto,
    @UserId() userId: number,
  ): Promise<UpdateChoreSelectionResponseDto> {
    return this.choreSelectionService.updateSelection(body, userId);
  }

  @ApiOperation({ summary: '내 집안일 목록 조회 API' })
  @ApiResponse({ status: 200, description: '성공', type: GetChoresResponseDto })
  @Get()
  getChores(@UserId() userId: number): Promise<GetChoresResponseDto> {
    return this.choresService.findChores(userId);
  }

  @ApiOperation({ summary: '집안일 상세 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetChoreDetailResponseDto,
  })
  @Get(':id')
  getChoreDetail(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<GetChoreDetailResponseDto> {
    return this.choresService.getChoreDetail(id, userId);
  }

  @ApiOperation({ summary: '집안일 추가 API' })
  @ApiResponse({
    status: 201,
    description: '성공',
    type: GetChoreDetailResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: '이미 내 집안일에 있는 기본 집안일',
  })
  @Post()
  createChore(
    @Body() body: CreateChoreDto,
    @UserId() userId: number,
  ): Promise<GetChoreDetailResponseDto> {
    return this.choreSelectionService.createChore(body, userId);
  }

  @ApiOperation({ summary: '집안일 수정 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetChoreDetailResponseDto,
  })
  @Patch(':id')
  updateChore(
    @Param('id', ParsePgIntPipe) id: number,
    @Body() body: UpdateChoreDto,
    @UserId() userId: number,
  ): Promise<GetChoreDetailResponseDto> {
    return this.choresService.updateChore(id, body, userId);
  }

  @ApiOperation({ summary: '집안일 삭제 API' })
  @ApiResponse({ status: 200, description: '성공' })
  @Delete(':id')
  deleteChore(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<void> {
    return this.choresService.deleteChore(id, userId);
  }

  @ApiOperation({ summary: '집안일 미루기 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: SnoozeChoreResponseDto,
  })
  @Put(':id/snooze')
  snoozeChore(
    @Param('id', ParsePgIntPipe) id: number,
    @Body() body: SnoozeChoreDto,
    @UserId() userId: number,
  ): Promise<SnoozeChoreResponseDto> {
    return this.choresService.snoozeChore(id, body, userId);
  }

  @ApiOperation({ summary: '집안일 미루기 되돌리기 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: SnoozeChoreResponseDto,
  })
  @Delete(':id/snooze')
  unsnoozeChore(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<SnoozeChoreResponseDto> {
    return this.choresService.unsnoozeChore(id, userId);
  }

  @ApiOperation({ summary: '집안일 지금 깨우기 API' })
  @ApiResponse({ status: 200, description: '성공', type: WakeChoreResponseDto })
  @ApiResponse({ status: 409, description: '오늘 이미 한 집안일' })
  @HttpCode(200)
  @Post(':id/wake')
  wakeChore(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<WakeChoreResponseDto> {
    return this.todayChoresService.wakeChore(id, userId);
  }
}

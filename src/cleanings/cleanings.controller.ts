import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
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
import { CleaningsService } from './cleanings.service';
import { CreateCleaningDto } from './dto/request/create-cleaning.dto';
import { CheckCleaningChoreResponseDto } from './dto/response/check-cleaning-chore-response.dto';
import { FinishCleaningResponseDto } from './dto/response/finish-cleaning-response.dto';
import { GetCleaningResponseDto } from './dto/response/get-cleaning-response.dto';
import { UncheckCleaningChoreResponseDto } from './dto/response/uncheck-cleaning-chore-response.dto';

@ApiTags('Cleanings API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/cleanings')
export class CleaningsController {
  constructor(private readonly cleaningsService: CleaningsService) {}

  @ApiOperation({ summary: '대청소 만들기 API' })
  @ApiResponse({
    status: 201,
    description: '성공',
    type: GetCleaningResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: '예약했거나 진행 중인 대청소가 있음',
  })
  @Post()
  createCleaning(
    @Body() body: CreateCleaningDto,
    @UserId() userId: number,
  ): Promise<GetCleaningResponseDto> {
    return this.cleaningsService.createCleaning(body, userId);
  }

  /** 없으면 404 가 아니라 `data` 가 null 이다. */
  @ApiOperation({ summary: '지금 대청소 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공. 없으면 data 가 null',
    type: GetCleaningResponseDto,
  })
  @Get('current')
  getCurrentCleaning(
    @UserId() userId: number,
  ): Promise<GetCleaningResponseDto | null> {
    return this.cleaningsService.findCurrentCleaning(userId);
  }

  @ApiOperation({ summary: '예약한 대청소 시작 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetCleaningResponseDto,
  })
  @HttpCode(200)
  @Post(':id/start')
  startCleaning(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<GetCleaningResponseDto> {
    return this.cleaningsService.startCleaning(id, userId);
  }

  @ApiOperation({ summary: '대청소 항목 체크 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: CheckCleaningChoreResponseDto,
  })
  @Put(':id/checks/:choreId')
  checkChore(
    @Param('id', ParsePgIntPipe) id: number,
    @Param('choreId', ParsePgIntPipe) choreId: number,
    @UserId() userId: number,
  ): Promise<CheckCleaningChoreResponseDto> {
    return this.cleaningsService.checkChore(id, choreId, userId);
  }

  @ApiOperation({ summary: '대청소 항목 체크 취소 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: UncheckCleaningChoreResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: '체크한 뒤에 그 집안일을 따로 또 기록함',
  })
  @Delete(':id/checks/:choreId')
  uncheckChore(
    @Param('id', ParsePgIntPipe) id: number,
    @Param('choreId', ParsePgIntPipe) choreId: number,
    @UserId() userId: number,
  ): Promise<UncheckCleaningChoreResponseDto> {
    return this.cleaningsService.uncheckChore(id, choreId, userId);
  }

  @ApiOperation({ summary: '대청소 끝내기 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: FinishCleaningResponseDto,
  })
  @HttpCode(200)
  @Post(':id/finish')
  finishCleaning(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<FinishCleaningResponseDto> {
    return this.cleaningsService.finishCleaning(id, userId);
  }

  @ApiOperation({ summary: '대청소 그만두기 API' })
  @ApiResponse({ status: 200, description: '성공' })
  @Delete(':id')
  cancelCleaning(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<void> {
    return this.cleaningsService.cancelCleaning(id, userId);
  }
}

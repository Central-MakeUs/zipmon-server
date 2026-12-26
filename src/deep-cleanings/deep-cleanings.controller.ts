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
import { DeepCleaningsService } from './deep-cleanings.service';
import { CreateDeepCleaningDto } from './dto/request/create-deep-cleaning.dto';
import { CheckDeepCleaningChoreResponseDto } from './dto/response/check-deep-cleaning-chore-response.dto';
import { FinishDeepCleaningResponseDto } from './dto/response/finish-deep-cleaning-response.dto';
import { GetDeepCleaningResponseDto } from './dto/response/get-deep-cleaning-response.dto';
import { UncheckDeepCleaningChoreResponseDto } from './dto/response/uncheck-deep-cleaning-chore-response.dto';

@ApiTags('Deep Cleanings API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/deep-cleanings')
export class DeepCleaningsController {
  constructor(private readonly deepCleaningsService: DeepCleaningsService) {}

  @ApiOperation({ summary: '대청소 만들기 API' })
  @ApiResponse({
    status: 201,
    description: '성공',
    type: GetDeepCleaningResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: '예약했거나 진행 중인 대청소가 있음',
  })
  @Post()
  createDeepCleaning(
    @Body() body: CreateDeepCleaningDto,
    @UserId() userId: number,
  ): Promise<GetDeepCleaningResponseDto> {
    return this.deepCleaningsService.createDeepCleaning(body, userId);
  }

  /** 없으면 404 가 아니라 `data` 가 null 이다. */
  @ApiOperation({ summary: '지금 대청소 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공. 없으면 data 가 null',
    type: GetDeepCleaningResponseDto,
  })
  @Get('current')
  getCurrentDeepCleaning(
    @UserId() userId: number,
  ): Promise<GetDeepCleaningResponseDto | null> {
    return this.deepCleaningsService.findCurrentDeepCleaning(userId);
  }

  @ApiOperation({ summary: '예약한 대청소 시작 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetDeepCleaningResponseDto,
  })
  @HttpCode(200)
  @Post(':id/start')
  startDeepCleaning(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<GetDeepCleaningResponseDto> {
    return this.deepCleaningsService.startDeepCleaning(id, userId);
  }

  @ApiOperation({ summary: '대청소 항목 체크 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: CheckDeepCleaningChoreResponseDto,
  })
  @Put(':id/checks/:choreId')
  checkChore(
    @Param('id', ParsePgIntPipe) id: number,
    @Param('choreId', ParsePgIntPipe) choreId: number,
    @UserId() userId: number,
  ): Promise<CheckDeepCleaningChoreResponseDto> {
    return this.deepCleaningsService.checkChore(id, choreId, userId);
  }

  @ApiOperation({ summary: '대청소 항목 체크 취소 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: UncheckDeepCleaningChoreResponseDto,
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
  ): Promise<UncheckDeepCleaningChoreResponseDto> {
    return this.deepCleaningsService.uncheckChore(id, choreId, userId);
  }

  @ApiOperation({ summary: '대청소 끝내기 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: FinishDeepCleaningResponseDto,
  })
  @HttpCode(200)
  @Post(':id/finish')
  finishDeepCleaning(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<FinishDeepCleaningResponseDto> {
    return this.deepCleaningsService.finishDeepCleaning(id, userId);
  }

  @ApiOperation({ summary: '대청소 그만두기 API' })
  @ApiResponse({ status: 200, description: '성공' })
  @Delete(':id')
  cancelDeepCleaning(
    @Param('id', ParsePgIntPipe) id: number,
    @UserId() userId: number,
  ): Promise<void> {
    return this.deepCleaningsService.cancelDeepCleaning(id, userId);
  }
}

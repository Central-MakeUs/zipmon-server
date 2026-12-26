import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { DeepCleaningsService } from './deep-cleanings.service';
import { CreateDeepCleaningDto } from './dto/request/create-deep-cleaning.dto';
import { CreateDeepCleaningResponseDto } from './dto/response/create-deep-cleaning-response.dto';

@ApiTags('Deep Cleanings API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/deep-cleanings')
export class DeepCleaningsController {
  constructor(private readonly deepCleaningsService: DeepCleaningsService) {}

  @ApiOperation({ summary: '끝낸 대청소 기록 API' })
  @ApiResponse({
    status: 201,
    description: '성공',
    type: CreateDeepCleaningResponseDto,
  })
  @Post()
  createDeepCleaning(
    @Body() body: CreateDeepCleaningDto,
    @UserId() userId: number,
  ): Promise<CreateDeepCleaningResponseDto> {
    return this.deepCleaningsService.createDeepCleaning(body, userId);
  }
}

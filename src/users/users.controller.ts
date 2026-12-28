import { Body, Controller, Get, Patch, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { GetNicknameAvailabilityQueryDto } from './dto/request/get-nickname-availability-query.dto';
import { UpdateUserDto } from './dto/request/update-user.dto';
import { GetMyProfileResponseDto } from './dto/response/get-my-profile-response.dto';
import { GetNicknameAvailabilityResponseDto } from './dto/response/get-nickname-availability-response.dto';
import { UsersService } from './users.service';

@ApiTags('Users API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: '내 정보 조회 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetMyProfileResponseDto,
  })
  @Get('me')
  getMyProfile(@UserId() userId: number): Promise<GetMyProfileResponseDto> {
    return this.usersService.getMyProfile(userId);
  }

  @ApiOperation({ summary: '닉네임 사용 가능 확인 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetNicknameAvailabilityResponseDto,
  })
  @Get('nickname-availability')
  getNicknameAvailability(
    @Query() query: GetNicknameAvailabilityQueryDto,
    @UserId() userId: number,
  ): Promise<GetNicknameAvailabilityResponseDto> {
    return this.usersService.getNicknameAvailability(query.nickname, userId);
  }

  @ApiOperation({ summary: '내 정보 수정 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: GetMyProfileResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'NICKNAME_TAKEN — 다른 사람이 쓰는 닉네임',
  })
  @Patch('me')
  updateUser(
    @Body() body: UpdateUserDto,
    @UserId() userId: number,
  ): Promise<GetMyProfileResponseDto> {
    return this.usersService.updateUser(body, userId);
  }
}

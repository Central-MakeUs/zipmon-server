import { Body, Controller, Param, Patch, Put, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserId } from 'src/auth-token/decorators/user-id.decorator';
import { AccessTokenGuard } from 'src/auth-token/guards/access-token.guard';
import { ParsePgIntPipe } from 'src/common/pipes/parse-pg-int.pipe';
import { RegisterDeviceDto } from './dto/request/register-device.dto';
import { UpdateDeviceDto } from './dto/request/update-device.dto';
import { RegisterDeviceResponseDto } from './dto/response/register-device-response.dto';
import { UpdateDeviceResponseDto } from './dto/response/update-device-response.dto';
import { NotificationsService } from './services/notifications.service';

@ApiTags('Devices API')
@ApiBearerAuth('access-token')
@UseGuards(AccessTokenGuard)
@Controller('api/v1/devices')
export class DevicesController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @ApiOperation({ summary: '푸시 기기 등록 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: RegisterDeviceResponseDto,
  })
  @Put()
  registerDevice(
    @Body() body: RegisterDeviceDto,
    @UserId() userId: number,
  ): Promise<RegisterDeviceResponseDto> {
    return this.notificationsService.registerDevice(body, userId);
  }

  @ApiOperation({ summary: '기기 알림 켜고 끄기 API' })
  @ApiResponse({
    status: 200,
    description: '성공',
    type: UpdateDeviceResponseDto,
  })
  @Patch(':id')
  updateDevice(
    @Param('id', ParsePgIntPipe) id: number,
    @Body() body: UpdateDeviceDto,
    @UserId() userId: number,
  ): Promise<UpdateDeviceResponseDto> {
    return this.notificationsService.updateDevice(id, body, userId);
  }
}

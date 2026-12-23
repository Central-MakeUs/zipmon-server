import { Module } from '@nestjs/common';
import { AuthTokenService } from './auth-token.service';

/** 가드만 필요한 모듈이 가져다 쓴다. 다른 도메인 모듈을 import 하지 않는다. */
@Module({
  exports: [AuthTokenService],
  providers: [AuthTokenService],
})
export class AuthTokenModule {}

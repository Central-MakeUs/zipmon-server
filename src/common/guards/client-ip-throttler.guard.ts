import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Request } from 'express';

/**
 * 요청 수를 실제 사용자의 IP 로 센다. Railway 는 프록시를 거쳐 들어와서 `req.ip` 로 세면
 * 모든 사용자가 한도를 같이 쓰게 된다. 사용자 IP 는 Railway 가 `X-Real-IP` 로 알려 준다.
 */
@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected getTracker(req: Request): Promise<string> {
    const realIp = req.headers['x-real-ip'];

    return Promise.resolve(
      typeof realIp === 'string' ? realIp : (req.ip ?? 'unknown'),
    );
  }
}

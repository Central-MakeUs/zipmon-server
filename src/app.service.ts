import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  HEALTH_PING_TIMEOUT_MS,
  HealthCheckResult,
  HealthComponentStatus,
} from './common/const/health-check.const';

@Injectable()
export class AppService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * 프로세스 생존 + DB 연결을 함께 확인한다. 실패해도 throw 하지 않고 본문으로 돌려준다 —
   * 전역 예외 필터가 throw 된 본문을 {code,message} 로 덮어쓴다. 상태 코드(200 / 503)는 컨트롤러가 정한다.
   */
  async checkHealth(): Promise<HealthCheckResult> {
    const database = await this.measure(this.dataSource.query('SELECT 1'));

    return {
      status: database.status === 'up' ? 'ok' : 'error',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      checks: { database },
    };
  }

  private async measure(
    ping: Promise<unknown>,
  ): Promise<HealthComponentStatus> {
    const start = Date.now();
    /** 타임아웃이 이기면 ping 은 계속 pending 이므로 unhandled rejection 을 막는다. */
    ping.catch(() => {});
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () =>
          reject(
            new Error(`health check timeout after ${HEALTH_PING_TIMEOUT_MS}ms`),
          ),
        HEALTH_PING_TIMEOUT_MS,
      );
    });

    try {
      await Promise.race([ping, timeout]);
      return { status: 'up', responseTime: Date.now() - start };
    } catch (e) {
      return {
        status: 'down',
        error: e instanceof Error ? e.message : String(e),
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

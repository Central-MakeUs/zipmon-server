import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { REFRESH_TOKEN_CLEANUP_CRON } from '../const/refresh-token.const';
import { AuthService } from '../services/auth.service';

@Injectable()
export class RefreshTokenCleanupScheduler {
  private readonly logger = new Logger(RefreshTokenCleanupScheduler.name);

  constructor(private readonly authService: AuthService) {}

  @Cron(REFRESH_TOKEN_CLEANUP_CRON, { timeZone: 'UTC' })
  async handleCleanup(): Promise<void> {
    try {
      const count = await this.authService.deleteExpiredRefreshTokens();
      this.logger.log(`만료된 재발급 토큰 ${count}개를 지웠습니다.`);
    } catch (error) {
      this.logger.error(
        '만료된 재발급 토큰을 지우지 못했습니다.',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}

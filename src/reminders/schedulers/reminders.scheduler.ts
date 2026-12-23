import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { REMINDER_SWEEP_CRON } from '../const/reminder.const';
import { RemindersService } from '../reminders.service';

@Injectable()
export class RemindersScheduler {
  private readonly logger = new Logger(RemindersScheduler.name);

  constructor(private readonly remindersService: RemindersService) {}

  @Cron(REMINDER_SWEEP_CRON, { timeZone: 'UTC', waitForCompletion: true })
  async sendReminders(): Promise<void> {
    try {
      const count = await this.remindersService.sweep();
      if (count > 0) this.logger.log(`알림 ${count}건 발송`);
    } catch (error) {
      this.logger.error('알림 발송 실패', error);
    }
  }
}

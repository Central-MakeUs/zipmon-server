import { Module } from '@nestjs/common';
import { ChoresModule } from 'src/chores/chores.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { UsersModule } from 'src/users/users.module';
import { RemindersService } from './reminders.service';
import { RemindersScheduler } from './schedulers/reminders.scheduler';

@Module({
  imports: [ChoresModule, NotificationsModule, UsersModule],
  providers: [RemindersService, RemindersScheduler],
})
export class RemindersModule {}

import { Injectable, Logger } from '@nestjs/common';
import { ChoreRecordsService } from 'src/chores/services/chore-records.service';
import { TodayChoresService } from 'src/chores/services/today-chores.service';
import {
  addDays,
  getLocalDateTime,
  getWeekStart,
} from 'src/common/utils/local-date';
import { PushMessage } from 'src/notifications/const/fcm.const';
import { PushType } from 'src/notifications/const/push-type.const';
import { NotificationsService } from 'src/notifications/services/notifications.service';
import { UserModel } from 'src/users/entities/users.entity';
import { UsersService } from 'src/users/users.service';
import { getDuePushType } from './const/reminder.const';
import { REMINDERS_MESSAGE } from './const/reminders-message.const';

@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly notificationsService: NotificationsService,
    private readonly todayChoresService: TodayChoresService,
    private readonly choreRecordsService: ChoreRecordsService,
  ) {}

  /** 지금 저녁 8시이거나 일요일 밤 9시인 시간대의 사용자에게 보낸다. 보낸 수를 준다. */
  async sweep(now = new Date()): Promise<number> {
    /** FCM 설정이 없을 때 기록만 남기면, 설정을 넣은 뒤에도 그날은 못 보낸다. */
    if (!this.notificationsService.canSendPush()) return 0;

    const dueByTimeZone = new Map<string, { type: PushType; today: string }>();
    const timeZones = await this.usersService.findTimeZones();
    for (const timeZone of timeZones) {
      const local = getLocalDateTime(now, timeZone);
      const isSunday = addDays(getWeekStart(local.date), 6) === local.date;
      const type = getDuePushType(local, isSunday);
      if (type) dueByTimeZone.set(timeZone, { type, today: local.date });
    }

    const users = await this.usersService.findOnboardedUsersByTimeZones([
      ...dueByTimeZone.keys(),
    ]);
    const pushOnUserIds = await this.notificationsService.findUserIdsWithPushOn(
      users.map((user) => user.id),
    );

    let sentCount = 0;
    for (const user of users) {
      const due = dueByTimeZone.get(user.timezone);
      if (!due || !pushOnUserIds.has(user.id)) continue;

      /** 한 사용자의 실패가 나머지의 알림을 막지 않게 한다. */
      try {
        const message =
          due.type === PushType.DAILY
            ? await this.findDailyMessage(user, due.today)
            : await this.findWeeklyCardMessage(user, due.today);
        if (!message) continue;

        const isSent = await this.notificationsService.sendOncePerDay(
          user.id,
          due.type,
          due.today,
          message,
        );
        if (isSent) sentCount += 1;
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        this.logger.error(
          `${due.type} 알림 실패(userId=${user.id}): ${reason}`,
        );
      }
    }

    return sentCount;
  }

  /** 할 일이 없거나 모두 끝냈으면 null 이다. */
  private async findDailyMessage(
    user: UserModel,
    today: string,
  ): Promise<PushMessage | null> {
    const chore = await this.todayChoresService.findChoreToRemind(user, today);
    if (!chore) return null;

    return {
      title: REMINDERS_MESSAGE.TITLE,
      body: REMINDERS_MESSAGE.daily(
        chore.monsterName,
        chore.choreName,
        chore.estimatedMinutes,
      ),
      data: { type: PushType.DAILY },
    };
  }

  /** 이번 주에 끝낸 집안일이 없으면 null 이다. */
  private async findWeeklyCardMessage(
    user: UserModel,
    today: string,
  ): Promise<PushMessage | null> {
    const weekStart = getWeekStart(today);
    const records = await this.choreRecordsService.findRecordsBetween(
      user.id,
      weekStart,
      today,
      user.timezone,
    );
    if (records.length === 0) return null;

    return {
      title: REMINDERS_MESSAGE.TITLE,
      body: REMINDERS_MESSAGE.weeklyCard(records.length),
      data: { type: PushType.WEEKLY_CARD, weekStart },
    };
  }
}

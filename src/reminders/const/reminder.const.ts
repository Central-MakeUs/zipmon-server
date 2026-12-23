import { PushType } from 'src/notifications/const/push-type.const';
import { LocalDateTime } from 'src/common/utils/local-date';

/** 15분 단위 시차(네팔 +05:45)가 있어 자주 돌고, 대상자는 사용자의 시간대로 고른다. */
export const REMINDER_SWEEP_CRON = '*/5 * * * *';

export const DAILY_REMINDER_HOUR = 20;
export const WEEKLY_CARD_HOUR = 21;

/** 한 번을 놓쳐도 다음 번이 보내도록 정각부터 이만큼은 대상으로 본다. 두 번 나가는 것은 `push_logs` 가 막는다. */
export const REMINDER_WINDOW_MINUTES = 15;

/** 그 현지 시각에 보낼 알림. 없으면 null 이다. */
export function getDuePushType(
  local: LocalDateTime,
  isSunday: boolean,
): PushType | null {
  if (local.minute >= REMINDER_WINDOW_MINUTES) return null;
  if (local.hour === DAILY_REMINDER_HOUR) return PushType.DAILY;
  if (local.hour === WEEKLY_CARD_HOUR && isSunday) return PushType.WEEKLY_CARD;

  return null;
}

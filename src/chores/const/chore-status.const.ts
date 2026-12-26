import {
  addDays,
  getDaysBetween,
  getLocalDate,
} from 'src/common/utils/local-date';
import { UserChoreModel } from '../entities/user-chore.entity';

export enum ChoreStatus {
  NEW = 'new',
  TODAY = 'today',
  OVERDUE = 'overdue',
  ASLEEP = 'asleep',
}

/** 이만큼 밀린 집안일이 있으면 몬스터가 커진다. */
export const GROWN_OVERDUE_DAYS = 3;

export type ChoreDates = Pick<
  UserChoreModel,
  'wokenOn' | 'snoozedUntil' | 'nextAppearOn' | 'lastDoneAt'
>;

export interface ChoreState {
  status: ChoreStatus;
  isAwake: boolean;
  /** `overdue` 일 때만 값이 있다. */
  overdueDays: number;
  /** 다음 등장일에서 지난 날. 한 번도 안 한 집안일도 센다. 아직 안 됐으면 음수고, 등장일이 없으면 0이다. */
  daysPast: number;
  isDoneToday: boolean;
}

/** 삭제하지 않은 집안일의 오늘 상태. 저장하지 않고 볼 때마다 계산한다. */
export function getChoreState(
  chore: ChoreDates,
  today: string,
  timeZone: string,
): ChoreState {
  const daysPast =
    chore.nextAppearOn === null ? 0 : getDaysBetween(chore.nextAppearOn, today);
  const isDoneToday =
    chore.lastDoneAt !== null &&
    getLocalDate(chore.lastDoneAt, timeZone) === today;
  const isAwake =
    chore.wokenOn === today && !isDoneToday && !isSnoozed(chore, today);

  let status = ChoreStatus.TODAY;
  if (!isAwake) status = ChoreStatus.ASLEEP;
  else if (chore.lastDoneAt === null) status = ChoreStatus.NEW;
  else if (daysPast > 0) status = ChoreStatus.OVERDUE;

  return {
    status,
    isAwake,
    overdueDays: status === ChoreStatus.OVERDUE ? daysPast : 0,
    daysPast,
    isDoneToday,
  };
}

/** 할 때가 됐는지. 깨어 있는지와는 다르다 — 하루 5구역에 못 들면 할 때가 돼도 잔다. */
export function isDue(chore: ChoreDates, today: string): boolean {
  return (
    chore.nextAppearOn !== null &&
    chore.nextAppearOn <= today &&
    !isSnoozed(chore, today)
  );
}

/** 자고 있는 집안일이 깨어날 날. 할 때가 됐는데 오늘 못 깨어난 것은 내일로 본다. 등장일이 없으면 null 이다. */
export function getWakeOn(chore: ChoreDates, today: string): string | null {
  if (chore.nextAppearOn === null) return null;

  const wakeOn =
    chore.snoozedUntil !== null && chore.snoozedUntil > chore.nextAppearOn
      ? chore.snoozedUntil
      : chore.nextAppearOn;

  return wakeOn > today ? wakeOn : addDays(today, 1);
}

function isSnoozed(chore: ChoreDates, today: string): boolean {
  return chore.snoozedUntil !== null && chore.snoozedUntil > today;
}

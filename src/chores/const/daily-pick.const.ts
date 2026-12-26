import { getDaysBetween, getLocalDate } from 'src/common/utils/local-date';
import { ZoneInfo } from 'src/sections/const/section.const';
import { UserChoreModel } from '../entities/user-chore.entity';
import { DAILY_AWAKE_ZONE_LIMIT } from './chore.const';
import { isDue } from './chore-status.const';

export type PickableChore = Pick<
  UserChoreModel,
  | 'id'
  | 'zoneCode'
  | 'cycleDays'
  | 'nextAppearOn'
  | 'snoozedUntil'
  | 'wokenOn'
  | 'lastDoneAt'
> & { estimatedMinutes: number };

export interface RankedZone<T extends PickableChore> {
  zoneCode: string;
  chores: T[];
}

/**
 * 구역을 먼저 깨울 순서로 줄 세운다.
 * 전에 깨어났는데 일이 남은 구역 → 가장 오래 밀린 구역 → 예상 시간이 짧은 구역 → 섹션·구역 순서.
 */
export function rankZones<T extends PickableChore>(
  chores: T[],
  zoneInfoMap: Map<string, ZoneInfo>,
  today: string,
  timeZone: string,
): RankedZone<T>[] {
  const choresByZone = new Map<string, T[]>();
  for (const chore of chores) {
    const zoneChores = choresByZone.get(chore.zoneCode) ?? [];
    choresByZone.set(chore.zoneCode, [...zoneChores, chore]);
  }

  return [...choresByZone]
    .map(([zoneCode, zoneChores]) => ({
      zoneCode,
      chores: zoneChores,
      isLeftOver: zoneChores.some((chore) =>
        isLeftOver(chore, today, timeZone),
      ),
      daysPast: Math.max(
        ...zoneChores.map((chore) =>
          /** 등장일이 없는 것은 오늘 직접 깨운 집안일이다. */
          chore.nextAppearOn === null
            ? 0
            : getDaysBetween(chore.nextAppearOn, today),
        ),
      ),
      estimatedMinutes: zoneChores.reduce(
        (sum, chore) => sum + chore.estimatedMinutes,
        0,
      ),
      order: zoneInfoMap.get(zoneCode)?.order ?? 0,
    }))
    .sort(
      (a, b) =>
        Number(b.isLeftOver) - Number(a.isLeftOver) ||
        b.daysPast - a.daysPast ||
        a.estimatedMinutes - b.estimatedMinutes ||
        a.order - b.order,
    )
    .map(({ zoneCode, chores: zoneChores }) => ({
      zoneCode,
      chores: zoneChores,
    }));
}

/** 오늘 깨어날 집안일의 id. 매일 하는 일은 모두, 나머지는 5구역까지 고른다. */
export function pickChoreIdsToWake(
  chores: PickableChore[],
  zoneInfoMap: Map<string, ZoneInfo>,
  today: string,
  timeZone: string,
): number[] {
  const dueChores = chores.filter((chore) => isDue(chore, today));
  const dailyChores = dueChores.filter((chore) => chore.cycleDays === 1);
  const otherChores = dueChores.filter((chore) => chore.cycleDays !== 1);
  const pickedZones = rankZones(
    otherChores,
    zoneInfoMap,
    today,
    timeZone,
  ).slice(0, DAILY_AWAKE_ZONE_LIMIT);

  return [...dailyChores, ...pickedZones.flatMap((zone) => zone.chores)].map(
    (chore) => chore.id,
  );
}

/** 오늘보다 전에 깨어났는데 그 뒤로 하지 않은 집안일인지. */
function isLeftOver(
  chore: PickableChore,
  today: string,
  timeZone: string,
): boolean {
  if (chore.wokenOn === null || chore.wokenOn >= today) return false;

  return (
    chore.lastDoneAt === null ||
    getLocalDate(chore.lastDoneAt, timeZone) < chore.wokenOn
  );
}

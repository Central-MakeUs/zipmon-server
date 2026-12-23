/** 날짜만 다루는 값은 모두 사용자의 현지 날짜 'YYYY-MM-DD' 문자열이다. */

const DAY_MS = 24 * 60 * 60 * 1000;

export interface LocalDateTime {
  date: string;
  hour: number;
  minute: number;
}

export function getLocalDateTime(at: Date, timeZone: string): LocalDateTime {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(at);
  const valueOf = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  return {
    date: `${valueOf('year')}-${valueOf('month')}-${valueOf('day')}`,
    hour: Number(valueOf('hour')),
    minute: Number(valueOf('minute')),
  };
}

export function getLocalDate(at: Date, timeZone: string): string {
  return getLocalDateTime(at, timeZone).date;
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** `from` 에서 `to` 까지 며칠 지났는지. `to` 가 앞이면 음수다. */
export function getDaysBetween(from: string, to: string): number {
  return (
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS
  );
}

/** 그 날짜가 든 주의 월요일. */
export function getWeekStart(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();

  return addDays(date, -((day + 6) % 7));
}

/** 현지 날짜의 0시가 실제로 언제인지. 기간 조회의 경계로 쓴다. */
export function getStartOfLocalDate(date: string, timeZone: string): Date {
  const wallClock = Date.parse(`${date}T00:00:00Z`);
  const offsetAt = (time: number) => {
    const local = getLocalDateTime(new Date(time), timeZone);

    return (
      Date.parse(`${local.date}T00:00:00Z`) +
      (local.hour * 60 + local.minute) * 60_000 -
      time
    );
  };
  /** 서머타임이 바뀌는 날은 첫 계산의 시차가 틀릴 수 있어 구한 시각으로 한 번 더 잰다. */
  const guess = wallClock - offsetAt(wallClock);

  return new Date(wallClock - offsetAt(guess));
}

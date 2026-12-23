import {
  addDays,
  getDaysBetween,
  getLocalDate,
  getStartOfLocalDate,
  getWeekStart,
} from '../../utils/local-date';

describe('local-date', () => {
  it('같은 시각도 시간대에 따라 날짜가 다르다', () => {
    const at = new Date('2026-12-23T15:30:00Z');

    expect(getLocalDate(at, 'Asia/Seoul')).toBe('2026-12-24');
    expect(getLocalDate(at, 'America/New_York')).toBe('2026-12-23');
  });

  it('달과 해가 바뀌어도 날짜를 더하고 뺀다', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(getDaysBetween('2026-12-30', '2027-01-02')).toBe(3);
    expect(getDaysBetween('2026-12-23', '2026-12-20')).toBe(-3);
  });

  it.each([
    ['2026-12-21', '2026-12-21'],
    ['2026-12-23', '2026-12-21'],
    ['2026-12-27', '2026-12-21'],
    ['2026-12-28', '2026-12-28'],
  ])('%s 의 주는 월요일 %s 에 시작한다', (date, monday) => {
    expect(getWeekStart(date)).toBe(monday);
  });

  it.each([
    ['2026-12-23', 'Asia/Seoul', '2026-12-22T15:00:00.000Z'],
    ['2026-12-23', 'Asia/Kathmandu', '2026-12-22T18:15:00.000Z'],
    /** 뉴욕은 2026-03-08 02시에 서머타임이 시작한다. */
    ['2026-03-08', 'America/New_York', '2026-03-08T05:00:00.000Z'],
    ['2026-03-09', 'America/New_York', '2026-03-09T04:00:00.000Z'],
  ])('%s %s 의 0시', (date, timeZone, expected) => {
    expect(getStartOfLocalDate(date, timeZone).toISOString()).toBe(expected);
  });
});

import { getDuePushType } from '../../const/reminder.const';

describe('getDuePushType', () => {
  it.each([
    [19, 59, false, null],
    [20, 0, false, 'daily'],
    [20, 14, true, 'daily'],
    [20, 15, false, null],
    [21, 0, true, 'weekly_card'],
    [21, 0, false, null],
  ])('%i시 %i분, 일요일 %s → %s', (hour, minute, isSunday, expected) => {
    const local = { date: '2026-12-27', hour, minute };

    expect(getDuePushType(local, isSunday)).toBe(expected);
  });
});

import { getReducedCells } from '../../const/boss.const';

describe('getReducedCells', () => {
  it.each([
    ['기록 없음', [], 0],
    ['하루 4칸까지', Array<string>(6).fill('2026-12-23'), 4],
    [
      '날짜마다 따로 센다',
      [...Array<string>(5).fill('2026-12-22'), '2026-12-23', '2026-12-23'],
      6,
    ],
  ])('%s', (_name, doneDates, expected) => {
    expect(getReducedCells(doneDates)).toBe(expected);
  });
});

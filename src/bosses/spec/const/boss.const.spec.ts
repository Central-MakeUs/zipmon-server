import { getCellNumbers, getReducedCells } from '../../const/boss.const';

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

describe('getCellNumbers', () => {
  it('하루 4칸을 넘긴 것은 null 이고, 다음 날 이어서 센다', () => {
    const doneDates = [
      ...Array<string>(5).fill('2026-12-22'),
      '2026-12-23',
      '2026-12-23',
    ];

    expect(getCellNumbers(doneDates, 10)).toEqual([1, 2, 3, 4, null, 5, 6]);
  });

  it('칸이 다 찬 뒤의 것은 null 이다', () => {
    const doneDates = Array<string>(4).fill('2026-12-22');

    expect(getCellNumbers(doneDates, 3)).toEqual([1, 2, 3, null]);
  });
});

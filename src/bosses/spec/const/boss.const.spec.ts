import { getCellNumbers, getReducedCells } from '../../const/boss.const';

describe('getReducedCells', () => {
  it.each([
    ['기록 없음', [], 0],
    ['하루 8칸까지', Array<string>(10).fill('2026-12-23'), 8],
    [
      '날짜마다 따로 센다',
      [...Array<string>(9).fill('2026-12-22'), '2026-12-23', '2026-12-23'],
      10,
    ],
  ])('%s', (_name, doneDates, expected) => {
    expect(getReducedCells(doneDates)).toBe(expected);
  });
});

describe('getCellNumbers', () => {
  it('하루 8칸을 넘긴 것은 null 이고, 다음 날 이어서 센다', () => {
    const doneDates = [
      ...Array<string>(9).fill('2026-12-22'),
      '2026-12-23',
      '2026-12-23',
    ];

    expect(getCellNumbers(doneDates, 15)).toEqual([
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      null,
      9,
      10,
    ]);
  });

  it('칸이 다 찬 뒤의 것은 null 이다', () => {
    const doneDates = Array<string>(4).fill('2026-12-22');

    expect(getCellNumbers(doneDates, 3)).toEqual([1, 2, 3, null]);
  });
});

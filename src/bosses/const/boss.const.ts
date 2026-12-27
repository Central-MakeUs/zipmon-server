/** 큰 몬스터의 체력(칸). 1차는 모든 사용자가 같다(W-2). */
export const BOSS_TOTAL_CELLS = 15;

/** 하루에 줄일 수 있는 칸. 끝낸 집안일 1개가 1칸이고, 대청소에서 끝낸 것도 똑같이 센다(W-2, D-7b). */
export const BOSS_DAILY_CELL_LIMIT = 8;

/** 한 주 요약에 보여 줄 많이 한 집안일 수(R-3). */
export const TOP_CHORES_LIMIT = 3;

/**
 * 끝낸 날짜 목록(오래된 것부터, 한 건에 하나)마다 몇 번째 칸을 채웠는지. 하루 상한을 넘겼거나
 * 칸이 다 찬 뒤의 것은 null 이다.
 */
export function getCellNumbers(
  doneDates: string[],
  totalCells: number,
): (number | null)[] {
  return doneDates.map((_date, index) => {
    const before = getReducedCells(doneDates.slice(0, index));
    const after = getReducedCells(doneDates.slice(0, index + 1));

    return after > before && after <= totalCells ? after : null;
  });
}

/** 끝낸 날짜 목록(한 건에 하나)으로 줄인 칸을 센다. 날짜마다 하루 상한까지만 줄어든다. */
export function getReducedCells(doneDates: string[]): number {
  const countByDate = new Map<string, number>();
  for (const date of doneDates) {
    countByDate.set(date, (countByDate.get(date) ?? 0) + 1);
  }

  return [...countByDate.values()].reduce(
    (sum, count) => sum + Math.min(BOSS_DAILY_CELL_LIMIT, count),
    0,
  );
}

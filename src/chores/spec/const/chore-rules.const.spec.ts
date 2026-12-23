import { ZoneInfo } from 'src/sections/const/section.const';
import { getChoreEstimate } from '../../const/chore-estimate.const';
import {
  ChoreDates,
  getChoreState,
  getWakeOn,
} from '../../const/chore-status.const';
import {
  PickableChore,
  pickChoreIdsToWake,
} from '../../const/daily-pick.const';
import { getPlantStage, isPlantWithered } from '../../const/plant.const';

const TODAY = '2026-12-23';
const SEOUL = 'Asia/Seoul';

describe('getChoreState', () => {
  const base: ChoreDates = {
    wokenOn: TODAY,
    snoozedUntil: null,
    nextAppearOn: TODAY,
    lastDoneAt: new Date('2026-12-16T03:00:00Z'),
  };

  it.each<[string, Partial<ChoreDates>, string, number]>([
    ['오늘 할 일', {}, 'today', 0],
    ['미리 깨움', { nextAppearOn: '2026-12-30' }, 'today', 0],
    ['2일 밀림', { nextAppearOn: '2026-12-21' }, 'overdue', 2],
    [
      '한 번도 안 했으면 밀려도 처음',
      { lastDoneAt: null, nextAppearOn: '2026-12-21' },
      'new',
      0,
    ],
    ['오늘 안 깨어남', { wokenOn: '2026-12-22' }, 'asleep', 0],
    ['미룸', { snoozedUntil: '2026-12-24' }, 'asleep', 0],
    ['미룬 날이 됨', { snoozedUntil: TODAY }, 'today', 0],
    /** 서울 23일 00:30 이다. UTC 날짜로 보면 22일이라 틀린다. */
    ['오늘 함', { lastDoneAt: new Date('2026-12-22T15:30:00Z') }, 'asleep', 0],
    ['어제 함', { lastDoneAt: new Date('2026-12-22T14:30:00Z') }, 'today', 0],
  ])('%s', (_name, values, status, overdueDays) => {
    const state = getChoreState({ ...base, ...values }, TODAY, SEOUL);

    expect(state).toMatchObject({ status, overdueDays });
  });

  it.each<[Partial<ChoreDates>, string]>([
    [{ nextAppearOn: '2026-12-30' }, '2026-12-30'],
    [{ snoozedUntil: '2026-12-26' }, '2026-12-26'],
    [{ nextAppearOn: '2026-12-30', snoozedUntil: '2026-12-26' }, '2026-12-30'],
    [{ nextAppearOn: '2026-12-20' }, '2026-12-24'],
  ])('%j 는 %s 에 깨어난다', (values, wakeOn) => {
    expect(getWakeOn({ ...base, ...values }, TODAY)).toBe(wakeOn);
  });
});

describe('pickChoreIdsToWake', () => {
  const zoneInfoMap = new Map(
    ['z0', 'z1', 'z2', 'z3', 'z4', 'z5', 'z6'].map((code, order) => [
      code,
      { code, order } as ZoneInfo,
    ]),
  );
  const chore = (
    id: number,
    zoneCode: string,
    values: Partial<PickableChore> = {},
  ): PickableChore => ({
    id,
    zoneCode,
    cycleDays: 7,
    nextAppearOn: TODAY,
    snoozedUntil: null,
    wokenOn: null,
    lastDoneAt: null,
    estimatedMinutes: 10,
    ...values,
  });
  const pick = (chores: PickableChore[]) =>
    pickChoreIdsToWake(chores, zoneInfoMap, TODAY, SEOUL).sort((a, b) => a - b);
  const seven = [0, 1, 2, 3, 4, 5, 6].map((n) => chore(n, `z${n}`));

  it('5구역까지 고르고, 동점이면 구역 순서를 따른다', () => {
    expect(pick([...seven].reverse())).toEqual([0, 1, 2, 3, 4]);
  });

  it('매일 하는 일은 구역 수에 세지 않고 모두 깨운다', () => {
    const daily = chore(9, 'z6', { cycleDays: 1 });

    expect(pick([...seven, daily])).toEqual([0, 1, 2, 3, 4, 9]);
  });

  it('고른 구역의 할 때가 된 집안일을 모두 깨우고, 아직이거나 미룬 것은 뺀다', () => {
    expect(
      pick([
        chore(1, 'z0'),
        chore(2, 'z0'),
        chore(3, 'z0', { nextAppearOn: '2026-12-24' }),
        chore(4, 'z0', { snoozedUntil: '2026-12-24' }),
      ]),
    ).toEqual([1, 2]);
  });

  it('전에 깨어났는데 남은 구역 → 오래 밀린 구역 → 시간이 짧은 구역 순이다', () => {
    const leftOver = chore(6, 'z6', { wokenOn: '2026-12-22' });
    const overdue = chore(5, 'z5', { nextAppearOn: '2026-12-01' });
    const short = chore(4, 'z4', { estimatedMinutes: 1 });

    expect(pick([...seven.slice(0, 4), short, overdue, leftOver])).toEqual([
      0, 1, 4, 5, 6,
    ]);
  });

  it('깨어난 날 끝낸 집안일은 남은 것으로 보지 않는다', () => {
    const done = chore(6, 'z6', {
      wokenOn: '2026-12-16',
      lastDoneAt: new Date('2026-12-16T03:00:00Z'),
    });

    expect(pick([...seven.slice(0, 6), done])).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('예상 시간과 화분', () => {
  it.each([
    [[], 10, 'base'],
    [[541], 10, 'last'],
    [[20], 1, 'last'],
    [[60, 180], 2, 'average'],
    [[60, 60, 60, 6000], 1, 'average'],
  ])('기록 %j 이면 %i분(%s)', (durations, estimatedMinutes, estimateBasis) => {
    expect(getChoreEstimate(10, durations)).toEqual({
      estimatedMinutes,
      estimateBasis,
    });
  });

  it.each([
    [0, 'basic'],
    [9, 'basic'],
    [10, 'growing'],
    [29, 'growing'],
    [30, 'flower'],
  ])('%i개면 %s', (count, stage) => {
    expect(getPlantStage(count)).toBe(stage);
  });

  it('마지막 처치에서 7일이 지나면 시든다', () => {
    const now = new Date('2026-12-23T00:00:00Z');

    expect(isPlantWithered(null, now)).toBe(false);
    expect(isPlantWithered(new Date('2026-12-16T00:00:01Z'), now)).toBe(false);
    expect(isPlantWithered(new Date('2026-12-16T00:00:00Z'), now)).toBe(true);
  });
});

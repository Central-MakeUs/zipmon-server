import { addDays } from 'src/common/utils/local-date';
import {
  getPlantState,
  isPlantWithered,
  PlantStage,
} from '../../const/plant.const';

/** 12-01 부터 하루도 안 빠지고 한 날들. */
const daysOf = (count: number) =>
  Array.from({ length: count }, (_, index) => addDays('2026-12-01', index));

describe('getPlantState', () => {
  it.each([
    [0, 'seed', null],
    [2, 'seed', null],
    [3, 'sprout', null],
    [5, 'sprout', null],
    [6, 'bud', 'tulip'],
    [8, 'bud', 'tulip'],
    [9, 'flower', 'tulip'],
  ])('%i일이면 %s(%s)', (count, stage, flowerCode) => {
    const dates = daysOf(count);

    expect(getPlantState(dates, dates.at(-1) ?? '2026-12-01')).toEqual({
      stage,
      flowerCode,
      shelvedFlowers: [],
    });
  });

  it('이어진 날이 아니어도 센다', () => {
    const { stage } = getPlantState(
      ['2026-10-01', '2026-11-01', '2026-12-01'],
      '2026-12-20',
    );

    expect(stage).toBe('sprout');
  });

  it('핀 날부터 3일은 방에 있고, 4일째에 아무것도 안 해도 선반으로 간다', () => {
    expect(getPlantState(daysOf(9), '2026-12-11').stage).toBe('flower');
    expect(getPlantState(daysOf(9), '2026-12-12')).toEqual({
      stage: 'seed',
      flowerCode: null,
      shelvedFlowers: [{ code: 'tulip', shelvedOn: '2026-12-12' }],
    });
  });

  it('꽃이 방에 있는 동안 한 날은 다음 씨앗에 세지 않는다', () => {
    /** 9일째에 피고, 10·11일째는 세지 않고, 12일째가 새 씨앗의 첫날이다. */
    expect(getPlantState(daysOf(13), '2026-12-13').stage).toBe('seed');
    expect(getPlantState(daysOf(14), '2026-12-14').stage).toBe('sprout');
  });

  it('꽃은 튤립, 해바라기, 데이지 순서로 되풀이한다', () => {
    /** 한 송이에 11일(피기까지 9일 + 세지 않는 2일)이 걸린다. */
    const { shelvedFlowers } = getPlantState(daysOf(44), '2027-02-01');

    expect(shelvedFlowers.map(({ code }) => code)).toEqual([
      'tulip',
      'sunflower',
      'daisy',
      'tulip',
    ]);
  });
});

describe('isPlantWithered', () => {
  const now = new Date('2026-12-23T00:00:00Z');
  const weekAgo = new Date('2026-12-16T00:00:00Z');

  it('마지막 처치에서 7일이 지나면 고개를 숙인다', () => {
    const almost = new Date('2026-12-16T00:00:01Z');

    expect(isPlantWithered(PlantStage.SPROUT, null, now)).toBe(false);
    expect(isPlantWithered(PlantStage.SPROUT, almost, now)).toBe(false);
    expect(isPlantWithered(PlantStage.SPROUT, weekAgo, now)).toBe(true);
    expect(isPlantWithered(PlantStage.BUD, weekAgo, now)).toBe(true);
  });

  it('씨앗도 마르고, 한 번도 안 했으면 마르지 않는다', () => {
    expect(isPlantWithered(PlantStage.SEED, weekAgo, now)).toBe(true);
    expect(isPlantWithered(PlantStage.SEED, null, now)).toBe(false);
  });

  it('꽃은 시들지 않는다', () => {
    expect(isPlantWithered(PlantStage.FLOWER, weekAgo, now)).toBe(false);
  });
});

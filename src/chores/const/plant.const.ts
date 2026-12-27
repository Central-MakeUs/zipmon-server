import { addDays } from 'src/common/utils/local-date';

export enum PlantStage {
  SEED = 'seed',
  SPROUT = 'sprout',
  BUD = 'bud',
  FLOWER = 'flower',
}

/** 꽃이 피는 순서. 끝나면 처음부터 되풀이한다. `reward_items.code` 와 같은 값이다. */
export const FLOWER_CODES = ['tulip', 'sunflower', 'daisy'];

/** 다음 단계까지 집안일을 하나라도 끝낸 날 수. 이어진 날이 아니어도 된다. */
export const PLANT_SPROUT_DAYS = 3;
export const PLANT_BUD_DAYS = 6;
export const PLANT_FLOWER_DAYS = 9;

/** 핀 날부터 이만큼 방에 있다가 선반으로 간다. */
export const FLOWER_ROOM_DAYS = 3;

/** 마지막 처치에서 이만큼 지나면 고개를 숙인다. */
export const PLANT_WITHER_MS = 7 * 24 * 60 * 60 * 1000;

export interface ShelvedFlower {
  code: string;
  shelvedOn: string;
}

export interface PlantState {
  stage: PlantStage;
  /** 봉오리부터 어떤 꽃인지 보인다. 그 전에는 null 이다. */
  flowerCode: string | null;
  shelvedFlowers: ShelvedFlower[];
}

/**
 * 집안일을 끝낸 날 목록(오래된 것부터, 겹치지 않게)으로 오늘의 화분과 선반으로 간 꽃을 계산한다.
 * 꽃이 방에 있는 동안 끝낸 날은 다음 씨앗에 세지 않는다.
 */
export function getPlantState(doneDates: string[], today: string): PlantState {
  const shelvedFlowers: ShelvedFlower[] = [];
  let dayCount = 0;
  let shelvedOn: string | null = null;
  const currentCode = () =>
    FLOWER_CODES[shelvedFlowers.length % FLOWER_CODES.length];
  const shelveBy = (date: string) => {
    if (shelvedOn === null || date < shelvedOn) return;

    shelvedFlowers.push({ code: currentCode(), shelvedOn });
    shelvedOn = null;
    dayCount = 0;
  };

  for (const date of doneDates) {
    shelveBy(date);
    if (shelvedOn !== null) continue;

    dayCount += 1;
    if (dayCount === PLANT_FLOWER_DAYS) {
      shelvedOn = addDays(date, FLOWER_ROOM_DAYS);
    }
  }
  shelveBy(today);

  let stage = PlantStage.SEED;
  if (dayCount >= PLANT_FLOWER_DAYS) stage = PlantStage.FLOWER;
  else if (dayCount >= PLANT_BUD_DAYS) stage = PlantStage.BUD;
  else if (dayCount >= PLANT_SPROUT_DAYS) stage = PlantStage.SPROUT;

  return {
    stage,
    flowerCode: dayCount >= PLANT_BUD_DAYS ? currentCode() : null,
    shelvedFlowers,
  };
}

/** 씨앗은 마른 흙, 새싹과 봉오리는 고개 숙인 모습이다. 꽃은 방에 있는 3일 동안 시들지 않는다. */
export function isPlantWithered(
  stage: PlantStage,
  lastDoneAt: Date | null,
  now: Date,
): boolean {
  return (
    stage !== PlantStage.FLOWER &&
    lastDoneAt !== null &&
    now.getTime() - lastDoneAt.getTime() >= PLANT_WITHER_MS
  );
}

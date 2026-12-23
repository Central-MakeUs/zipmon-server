export enum PlantStage {
  BASIC = 'basic',
  GROWING = 'growing',
  FLOWER = 'flower',
}

/** 화분이 자라는 데 필요한 끝낸 집안일 수. */
export const PLANT_GROWING_COUNT = 10;
export const PLANT_FLOWER_COUNT = 30;

/** 마지막 처치에서 이만큼 지나면 시든다. */
export const PLANT_WITHER_MS = 7 * 24 * 60 * 60 * 1000;

export function getPlantStage(doneCount: number): PlantStage {
  if (doneCount >= PLANT_FLOWER_COUNT) return PlantStage.FLOWER;
  if (doneCount >= PLANT_GROWING_COUNT) return PlantStage.GROWING;

  return PlantStage.BASIC;
}

export function isPlantWithered(lastDoneAt: Date | null, now: Date): boolean {
  return (
    lastDoneAt !== null &&
    now.getTime() - lastDoneAt.getTime() >= PLANT_WITHER_MS
  );
}

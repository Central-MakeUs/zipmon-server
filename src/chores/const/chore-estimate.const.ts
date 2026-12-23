export enum EstimateBasis {
  BASE = 'base',
  LAST = 'last',
  AVERAGE = 'average',
}

/** 평균을 낼 최근 기록 수. */
export const ESTIMATE_RECORDS_LIMIT = 3;

export interface ChoreEstimate {
  estimatedMinutes: number;
  estimateBasis: EstimateBasis;
}

/** `recentDurations` 는 걸린 시간(초)을 최근 것부터 담는다. */
export function getChoreEstimate(
  baseMinutes: number,
  recentDurations: number[],
): ChoreEstimate {
  const durations = recentDurations.slice(0, ESTIMATE_RECORDS_LIMIT);
  if (durations.length === 0) {
    return { estimatedMinutes: baseMinutes, estimateBasis: EstimateBasis.BASE };
  }

  const averageSec =
    durations.reduce((sum, duration) => sum + duration, 0) / durations.length;

  return {
    estimatedMinutes: Math.max(1, Math.ceil(averageSec / 60)),
    estimateBasis:
      durations.length === 1 ? EstimateBasis.LAST : EstimateBasis.AVERAGE,
  };
}

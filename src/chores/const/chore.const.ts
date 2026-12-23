/** 주기(일)의 범위. 1이면 매일 하는 일이고 하루 상한에 세지 않는다. DB CHECK 도 이 값을 쓴다. */
export const CYCLE_DAYS_MIN = 1;
export const CYCLE_DAYS_MAX = 90;

/** 직접 추가한 집안일의 기본 시간(분). */
export const CUSTOM_CHORE_BASE_MINUTES = 10;

/** 동작(steps·custom_steps)은 기본 집안일도 사용자 것도 0~5개다. */
export const CHORE_STEPS_MAX = 5;

/** 하루에 깨어나는 몬스터(구역) 수의 상한. 매일 하는 일과 직접 깨운 집안일은 세지 않는다. */
export const DAILY_AWAKE_ZONE_LIMIT = 5;

/** 한 번에 같이 시작할 수 있는 집안일 수. 타이머는 집안일마다 따로 돌고 기록도 따로 남는다(H-1d~H-1l). */
export const MULTI_START_LIMIT = 2;

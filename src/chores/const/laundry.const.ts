import { getLocalDate } from 'src/common/utils/local-date';
import { UserChoreModel } from '../entities/user-chore.entity';

/** 빨래 돌리기·널기·개기의 기본 집안일 번호(시트 C-44·C-04·C-43). */
export const WASH_TEMPLATE_ID = 44;
export const HANG_TEMPLATE_ID = 4;
export const FOLD_TEMPLATE_ID = 43;

/** 함께 고르고 함께 뺀다. */
export const LAUNDRY_TEMPLATE_IDS = [
  WASH_TEMPLATE_ID,
  HANG_TEMPLATE_ID,
  FOLD_TEMPLATE_ID,
];

/** 같은 날 깨어나는 둘. 주기와 미루기도 함께 바뀐다. */
export interface LaundryPair {
  wash: UserChoreModel;
  hang: UserChoreModel;
}

/** 빨래가 하나라도 있으면 셋을 모두 넣는다. */
export function withLaundrySet(templateIds: number[]): number[] {
  return templateIds.some((id) => LAUNDRY_TEMPLATE_IDS.includes(id))
    ? [...new Set([...templateIds, ...LAUNDRY_TEMPLATE_IDS])]
    : templateIds;
}

/** 돌리고 아직 안 널었는지. 같은 날 한 것은 순서와 상관없이 다 한 것으로 본다. */
export function isWaitingToHang(
  { wash, hang }: LaundryPair,
  timeZone: string,
): boolean {
  if (wash.lastDoneAt === null) return false;

  return (
    hang.lastDoneAt === null ||
    getLocalDate(wash.lastDoneAt, timeZone) >
      getLocalDate(hang.lastDoneAt, timeZone)
  );
}

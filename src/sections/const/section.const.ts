/** 계정을 만들 때 넣는 섹션. 1차는 3개가 모두에게 고정이다. */
export const DEFAULT_SECTION_CODES = ['living', 'kitchen', 'bath'];

/** 집안일 계산에 쓰는 구역 정보. */
export interface ZoneInfo {
  code: string;
  sectionCode: string;
  monsterName: string;
  /** 섹션 순서 → 구역 순서로 매긴 전체 순번. */
  order: number;
  /** 몬스터가 앞에 설 수 있는 가구. 먼저 설 순서대로. */
  standFurnitureCodes: string[];
}

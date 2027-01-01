import { FurnitureModel } from 'src/sections/entities/furniture.entity';
import { MonsterTypeModel } from 'src/sections/entities/monster-type.entity';
import { SectionModel } from 'src/sections/entities/section.entity';
import { ZoneModel } from 'src/sections/entities/zone.entity';

/** 값의 근거는 `docs/db-spec.md` 명세 B 와 구글 시트(집구조-에셋-몬스터)다. */
export const MONSTER_TYPE_SEEDS: MonsterTypeModel[] = [
  { code: 'cushion', name: '거실 몬스터' },
  { code: 'pot', name: '부엌 몬스터' },
  { code: 'bubble', name: '화장실 몬스터' },
];

export const SECTION_SEEDS: Omit<SectionModel, 'monsterType'>[] = [
  { code: 'living', monsterTypeCode: 'cushion', name: '거실', sort: 1 },
  { code: 'kitchen', monsterTypeCode: 'pot', name: '부엌', sort: 2 },
  { code: 'bath', monsterTypeCode: 'bubble', name: '화장실', sort: 3 },
];

/**
 * 구역 14곳과 섹션마다 '기타' 1곳. 기타는 직접 추가한 집안일이 어느 구역에도 안 맞을 때 쓰고, 기본 집안일과 가구가 없다.
 * 디자인은 섹션마다 2종(a·b)이고 기타(etc)는 모든 섹션이 1종을 색만 바꿔 쓴다. 디자인 배정과 색은 제안 값이다.
 */
export const ZONE_SEEDS: Omit<ZoneModel, 'section'>[] = [
  {
    code: 'living_desk',
    sectionCode: 'living',
    name: '책상·책장',
    monsterDesign: 'a',
    monsterColor: 'taupe',
    sort: 1,
  },
  {
    code: 'living_bed',
    sectionCode: 'living',
    name: '침대',
    monsterDesign: 'a',
    monsterColor: 'skyblue',
    sort: 2,
  },
  {
    code: 'living_closet',
    sectionCode: 'living',
    name: '옷장·거울',
    monsterDesign: 'b',
    monsterColor: 'taupe',
    sort: 3,
  },
  {
    code: 'living_trash',
    sectionCode: 'living',
    name: '쓰레기통',
    monsterDesign: 'a',
    monsterColor: 'yellow',
    sort: 4,
  },
  {
    code: 'living_floor',
    sectionCode: 'living',
    name: '바닥·현관',
    monsterDesign: 'b',
    monsterColor: 'yellow',
    sort: 5,
  },
  {
    code: 'living_etc',
    sectionCode: 'living',
    name: '기타',
    monsterDesign: 'etc',
    monsterColor: 'yellow',
    sort: 6,
  },
  {
    code: 'kitchen_sink',
    sectionCode: 'kitchen',
    name: '싱크대',
    monsterDesign: 'a',
    monsterColor: 'orange',
    sort: 1,
  },
  {
    code: 'kitchen_fridge',
    sectionCode: 'kitchen',
    name: '냉장고·수납',
    monsterDesign: 'b',
    monsterColor: 'cream',
    sort: 2,
  },
  {
    code: 'kitchen_stove',
    sectionCode: 'kitchen',
    name: '조리대',
    monsterDesign: 'b',
    monsterColor: 'orange',
    sort: 3,
  },
  {
    code: 'kitchen_table',
    sectionCode: 'kitchen',
    name: '바닥·식탁',
    monsterDesign: 'a',
    monsterColor: 'cream',
    sort: 4,
  },
  {
    code: 'kitchen_laundry',
    sectionCode: 'kitchen',
    name: '세탁기',
    monsterDesign: 'a',
    monsterColor: 'lime',
    sort: 5,
  },
  {
    code: 'kitchen_etc',
    sectionCode: 'kitchen',
    name: '기타',
    monsterDesign: 'etc',
    monsterColor: 'orange',
    sort: 6,
  },
  {
    code: 'bath_toilet',
    sectionCode: 'bath',
    name: '변기',
    monsterDesign: 'a',
    monsterColor: 'aqua',
    sort: 1,
  },
  {
    code: 'bath_basin',
    sectionCode: 'bath',
    name: '세면대',
    monsterDesign: 'b',
    monsterColor: 'mint',
    sort: 2,
  },
  {
    code: 'bath_shower',
    sectionCode: 'bath',
    name: '샤워실',
    monsterDesign: 'a',
    monsterColor: 'purple',
    sort: 3,
  },
  {
    code: 'bath_floor',
    sectionCode: 'bath',
    name: '바닥·매트',
    monsterDesign: 'b',
    monsterColor: 'aqua',
    sort: 4,
  },
  {
    code: 'bath_etc',
    sectionCode: 'bath',
    name: '기타',
    monsterDesign: 'etc',
    monsterColor: 'aqua',
    sort: 5,
  },
];

/**
 * 가스레인지와 전자레인지는 집안일 하나를 같이 써서 한 행이다. 집안일이 없는 장식(TV장·의자·수건걸이)은 넣지 않는다.
 * 화분은 `standOrder` 가 null 이다 — 몬스터가 화분 앞에는 서지 않는다.
 */
export const FURNITURE_SEEDS: Omit<FurnitureModel, 'zone'>[] = [
  { code: 'desk', zoneCode: 'living_desk', name: '책상', standOrder: 1 },
  { code: 'bookshelf', zoneCode: 'living_desk', name: '책장', standOrder: 2 },
  {
    code: 'shelf_table',
    zoneCode: 'living_desk',
    name: '선반·작은 테이블',
    standOrder: 3,
  },
  { code: 'rug', zoneCode: 'living_floor', name: '러그', standOrder: 1 },
  { code: 'bed', zoneCode: 'living_bed', name: '침대', standOrder: 1 },
  {
    code: 'washer',
    zoneCode: 'kitchen_laundry',
    name: '세탁기',
    standOrder: 1,
  },
  { code: 'closet', zoneCode: 'living_closet', name: '옷장', standOrder: 1 },
  { code: 'vanity', zoneCode: 'living_closet', name: '화장대', standOrder: 2 },
  {
    code: 'full_mirror',
    zoneCode: 'living_closet',
    name: '전신거울',
    standOrder: 3,
  },
  {
    code: 'trash_can',
    zoneCode: 'living_trash',
    name: '일반 쓰레기통',
    standOrder: 1,
  },
  {
    code: 'recycle_bin',
    zoneCode: 'living_trash',
    name: '분리수거함',
    standOrder: 2,
  },
  {
    code: 'shoe_rack',
    zoneCode: 'living_floor',
    name: '신발장',
    standOrder: 2,
  },
  { code: 'plant', zoneCode: 'living_desk', name: '화분', standOrder: null },
  { code: 'sink', zoneCode: 'kitchen_sink', name: '싱크대', standOrder: 1 },
  { code: 'fridge', zoneCode: 'kitchen_fridge', name: '냉장고', standOrder: 1 },
  {
    code: 'cabinet',
    zoneCode: 'kitchen_fridge',
    name: '수납장',
    standOrder: 2,
  },
  {
    code: 'food_waste_bin',
    zoneCode: 'kitchen_sink',
    name: '음식물쓰레기통',
    standOrder: 2,
  },
  {
    code: 'stove',
    zoneCode: 'kitchen_stove',
    name: '가스레인지·전자레인지',
    standOrder: 1,
  },
  {
    code: 'range_hood',
    zoneCode: 'kitchen_stove',
    name: '레인지 후드',
    standOrder: 2,
  },
  {
    code: 'dining_table',
    zoneCode: 'kitchen_table',
    name: '식탁',
    standOrder: 1,
  },
  { code: 'toilet', zoneCode: 'bath_toilet', name: '변기', standOrder: 1 },
  { code: 'washbasin', zoneCode: 'bath_basin', name: '세면대', standOrder: 1 },
  {
    code: 'basin_mirror',
    zoneCode: 'bath_basin',
    name: '세면대 거울',
    standOrder: 2,
  },
  {
    code: 'shower_booth',
    zoneCode: 'bath_shower',
    name: '샤워부스',
    standOrder: 1,
  },
  {
    code: 'bath_mat',
    zoneCode: 'bath_floor',
    name: '욕실 매트',
    standOrder: 1,
  },
];

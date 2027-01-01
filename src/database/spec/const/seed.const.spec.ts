import { FLOWER_CODES } from 'src/chores/const/plant.const';
import { RewardKind } from 'src/rewards/const/reward-kind.const';
import { CHORE_TEMPLATE_SEEDS } from '../../const/chore-template-seed.const';
import { REWARD_ITEM_SEEDS } from '../../const/reward-item-seed.const';
import {
  FURNITURE_SEEDS,
  MONSTER_TYPE_SEEDS,
  SECTION_SEEDS,
  ZONE_SEEDS,
} from '../../const/section-seed.const';

/** 개수와 합계는 `docs/db-spec.md` 명세 B 와 구글 시트의 합계 행이다. */
describe('마스터 시드', () => {
  const sectionOf = (zoneCode: string) =>
    ZONE_SEEDS.find((zone) => zone.code === zoneCode)?.sectionCode;

  it('개수가 명세와 같다', () => {
    expect(MONSTER_TYPE_SEEDS).toHaveLength(3);
    expect(SECTION_SEEDS).toHaveLength(3);
    expect(ZONE_SEEDS).toHaveLength(17);
    expect(FURNITURE_SEEDS).toHaveLength(25);
    expect(CHORE_TEMPLATE_SEEDS).toHaveLength(40);
    expect(REWARD_ITEM_SEEDS).toHaveLength(5);
  });

  it('꽃 기념품의 코드가 화분의 꽃과 같다', () => {
    expect(
      REWARD_ITEM_SEEDS.filter((item) => item.kind === RewardKind.FLOWER).map(
        (item) => item.code,
      ),
    ).toEqual(FLOWER_CODES);
  });

  it('섹션별 집안일 수와 시간 합계가 시트와 같다', () => {
    const countOf = (sectionCode: string) =>
      CHORE_TEMPLATE_SEEDS.filter(
        (chore) => sectionOf(chore.zoneCode) === sectionCode,
      ).length;

    expect(['living', 'kitchen', 'bath'].map(countOf)).toEqual([16, 14, 10]);
    expect(
      CHORE_TEMPLATE_SEEDS.reduce((sum, chore) => sum + chore.baseMinutes, 0),
    ).toBe(448);
  });

  it('템플릿 id 는 뺀 6·16·18·28번을 빼고 1~44 가 한 번씩이다 — user_chores 가 가리키므로 바뀌면 안 된다', () => {
    const ids = CHORE_TEMPLATE_SEEDS.map((chore) => chore.id);

    expect([...ids].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 44 }, (_, index) => index + 1).filter(
        (id) => ![6, 16, 18, 28].includes(id),
      ),
    );
  });

  it('단계 문구가 모두 있고, 주기가 없는 것은 앞 집안일이 있다', () => {
    for (const chore of CHORE_TEMPLATE_SEEDS) {
      expect(chore.steps).toHaveLength(3);
      expect(chore.steps.every((step) => step.trim() !== '')).toBe(true);
      expect(chore.cycleDays === null).toBe(chore.followsTemplateId !== null);
    }
  });

  it('구역 안에서 집안일 순서가 겹치지 않는다', () => {
    const keys = CHORE_TEMPLATE_SEEDS.map(
      (chore) => `${chore.zoneCode}:${chore.sort}`,
    );

    expect(new Set(keys).size).toBe(keys.length);
  });
});

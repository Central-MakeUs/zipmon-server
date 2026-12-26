import { Logger } from '@nestjs/common';
import { ChoreTemplateModel } from 'src/chores/entities/chore-template.entity';
import { RewardItemModel } from 'src/rewards/entities/reward-item.entity';
import { FurnitureModel } from 'src/sections/entities/furniture.entity';
import { MonsterTypeModel } from 'src/sections/entities/monster-type.entity';
import { SectionModel } from 'src/sections/entities/section.entity';
import { ZoneModel } from 'src/sections/entities/zone.entity';
import { DataSource } from 'typeorm';
import { CHORE_TEMPLATE_SEEDS } from './const/chore-template-seed.const';
import { REWARD_ITEM_SEEDS } from './const/reward-item-seed.const';
import {
  FURNITURE_SEEDS,
  MONSTER_TYPE_SEEDS,
  SECTION_SEEDS,
  ZONE_SEEDS,
} from './const/section-seed.const';

/**
 * 마스터 테이블 6개를 시드 값으로 맞춘다. 있으면 갱신하고 없으면 넣으므로 여러 번 돌려도 된다.
 * 시드에서 뺀 행은 지우지 않는다 — `user_chores`·`user_rewards` 가 가리키고 있을 수 있어서 마이그레이션으로 지운다.
 */
export async function runSeed(dataSource: DataSource): Promise<void> {
  await dataSource.transaction(async (manager) => {
    /** FK 가 가리키는 쪽부터 넣는다. */
    await manager.upsert(MonsterTypeModel, MONSTER_TYPE_SEEDS, ['code']);
    await manager.upsert(SectionModel, SECTION_SEEDS, ['code']);
    await manager.upsert(ZoneModel, ZONE_SEEDS, ['code']);
    await manager.upsert(FurnitureModel, FURNITURE_SEEDS, ['code']);
    await manager.upsert(RewardItemModel, REWARD_ITEM_SEEDS, ['code']);

    /** `upsert()` 는 자동 증가 컬럼에 준 id 를 버리고 새 번호로 넣어서, 넣을 컬럼에 id 를 직접 적는다. */
    await manager
      .createQueryBuilder()
      .insert()
      .into(ChoreTemplateModel, [
        'id',
        'zoneCode',
        'furnitureCode',
        'name',
        'cycleDays',
        'followsTemplateId',
        'baseMinutes',
        'steps',
        'sort',
      ])
      .values(CHORE_TEMPLATE_SEEDS)
      .orUpdate(
        [
          'zone_code',
          'furniture_code',
          'name',
          'cycle_days',
          'follows_template_id',
          'base_minutes',
          'steps',
          'sort',
          'updated_at',
        ],
        ['id'],
      )
      .execute();

    /** id 를 직접 넣으면 시퀀스가 1에 머물러서, 나중에 id 없이 넣는 행이 1번과 부딪힌다. */
    await manager.query(
      `SELECT setval(pg_get_serial_sequence('chore_templates', 'id'), (SELECT MAX(id) FROM chore_templates))`,
    );
  });
}

/** `npm run seed:run` 이 `node dist/database/run-seed.js` 로 부른다. */
async function main(): Promise<void> {
  const logger = new Logger('Seed');

  try {
    const { default: dataSource } = await import('./data-source');
    await dataSource.initialize();

    try {
      await runSeed(dataSource);
      logger.log(
        `시드 완료: 구역 ${ZONE_SEEDS.length}, 가구 ${FURNITURE_SEEDS.length}, 기본 집안일 ${CHORE_TEMPLATE_SEEDS.length}, 기념품 ${REWARD_ITEM_SEEDS.length}`,
      );
    } finally {
      await dataSource.destroy();
    }
  } catch (error) {
    logger.error(
      `시드 실패: ${error instanceof Error ? error.message : String(error)}`,
      error instanceof Error ? error.stack : undefined,
    );
    process.exit(1);
  }
}

if (require.main === module) {
  void main();
}

import { MigrationInterface, QueryRunner } from 'typeorm';

/** 구역이 바뀌는 기본 집안일. */
const MOVED_TEMPLATES = [
  { ids: '4, 43, 44', from: 'living_bed', to: 'kitchen_laundry' },
  { ids: '13, 17', from: 'living_window', to: 'living_desk' },
  { ids: '15', from: 'living_trash', to: 'living_floor' },
  { ids: '20', from: 'kitchen_trash', to: 'kitchen_sink' },
];

const MOVED_FURNITURE = [
  { code: 'washer', from: 'living_bed', to: 'kitchen_laundry' },
  { code: 'plant', from: 'living_window', to: 'living_desk' },
  { code: 'shoe_rack', from: 'living_trash', to: 'living_floor' },
  { code: 'food_waste_bin', from: 'kitchen_trash', to: 'kitchen_sink' },
];

/**
 * 창가·부엌 쓰레기 구역과 기본 집안일 16·28번을 없애고 세탁기 구역을 만든다. 시드는 뺀 행을 지우지 않아서 여기서 지운다.
 * 이름·순서와 기타 구역은 시드가 넣는다. 새 DB 에는 마스터 행이 없어서 아무것도 하지 않는다.
 */
export class RearrangeZones1798790400000 implements MigrationInterface {
  name = 'RearrangeZones1798790400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "zones" ("code", "section_code", "name", "monster_design", "monster_color", "sort")
       SELECT 'kitchen_laundry', "code", '세탁기', 'a', 'lime', 5 FROM "sections" WHERE "code" = 'kitchen'
       ON CONFLICT DO NOTHING`,
    );

    for (const { code, to } of MOVED_FURNITURE) {
      await queryRunner.query(
        `UPDATE "furniture" SET "zone_code" = '${to}' WHERE "code" = '${code}'`,
      );
    }
    for (const { ids, from, to } of MOVED_TEMPLATES) {
      await queryRunner.query(
        `UPDATE "chore_templates" SET "zone_code" = '${to}' WHERE "id" IN (${ids})`,
      );
      /** 사용자가 다른 구역으로 옮긴 것은 둔다. */
      await queryRunner.query(
        `UPDATE "user_chores" SET "zone_code" = '${to}' WHERE "template_id" IN (${ids}) AND "zone_code" = '${from}'`,
      );
    }

    /** 없어지는 구역에 사용자가 직접 넣은 집안일은 합쳐지는 구역으로 옮긴다. 삭제한 행도 FK 가 걸려 있다. */
    await queryRunner.query(
      `UPDATE "user_chores" SET "zone_code" = 'living_desk' WHERE "zone_code" = 'living_window'`,
    );
    await queryRunner.query(
      `UPDATE "user_chores" SET "zone_code" = 'kitchen_sink' WHERE "zone_code" = 'kitchen_trash'`,
    );

    /** 처치 기록이 가리키는 행은 지울 수 없어서, 템플릿과 끊고 삭제 처리한다. 지난 기록에는 이름이 그대로 나온다. */
    await queryRunner.query(
      `UPDATE "user_chores" SET "template_id" = NULL, "furniture_code" = NULL, "deleted_at" = COALESCE("deleted_at", now())
        WHERE "template_id" IN (16, 28)`,
    );
    await queryRunner.query(
      `DELETE FROM "chore_templates" WHERE "id" IN (16, 28)`,
    );
    await queryRunner.query(`DELETE FROM "furniture" WHERE "code" = 'sofa'`);
    await queryRunner.query(
      `DELETE FROM "zones" WHERE "code" IN ('living_window', 'kitchen_trash')`,
    );
  }

  /** 16·28번과 소파, 바뀐 이름·순서는 이전 시드가 넣는다. 삭제 처리한 사용자의 16·28번은 되살리지 못한다. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "zones" ("code", "section_code", "name", "monster_design", "monster_color", "sort")
       SELECT v."code", v."section_code", v."name", v."design", v."color", v."sort"
         FROM (VALUES ('living_window', 'living', '창가', 'b', 'skyblue', 6),
                      ('kitchen_trash', 'kitchen', '쓰레기', 'a', 'lime', 3))
              AS v("code", "section_code", "name", "design", "color", "sort")
         JOIN "sections" s ON s."code" = v."section_code"
       ON CONFLICT DO NOTHING`,
    );

    for (const { code, from } of MOVED_FURNITURE) {
      await queryRunner.query(
        `UPDATE "furniture" SET "zone_code" = '${from}' WHERE "code" = '${code}'`,
      );
    }
    for (const { ids, from, to } of MOVED_TEMPLATES) {
      await queryRunner.query(
        `UPDATE "chore_templates" SET "zone_code" = '${from}' WHERE "id" IN (${ids})`,
      );
      await queryRunner.query(
        `UPDATE "user_chores" SET "zone_code" = '${from}' WHERE "template_id" IN (${ids}) AND "zone_code" = '${to}'`,
      );
    }

    /** 이전에 없던 구역에 사용자가 넣은 집안일은 그 섹션의 바닥 구역으로 옮긴다. */
    await queryRunner.query(
      `UPDATE "user_chores" SET "zone_code" = CASE "zone_code"
         WHEN 'living_etc' THEN 'living_floor' WHEN 'bath_etc' THEN 'bath_floor' ELSE 'kitchen_table' END
        WHERE "zone_code" IN ('kitchen_laundry', 'living_etc', 'kitchen_etc', 'bath_etc')`,
    );
    await queryRunner.query(
      `DELETE FROM "zones" WHERE "code" IN ('kitchen_laundry', 'living_etc', 'kitchen_etc', 'bath_etc')`,
    );
  }
}

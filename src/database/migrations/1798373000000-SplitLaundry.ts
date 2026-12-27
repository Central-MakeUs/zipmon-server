import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 4번 "빨래 돌리기·널기"를 널기로 줄이고 44번 "빨래 돌리기"를 만든다. 시드보다 먼저 돌므로 44번도 여기서 넣는다.
 * 새 DB 에는 4번이 없어서 아무것도 하지 않고, 시드가 넣는다.
 */
export class SplitLaundry1798373000000 implements MigrationInterface {
  name = 'SplitLaundry1798373000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "chore_templates" ("id", "zone_code", "furniture_code", "name", "cycle_days", "base_minutes", "steps", "sort")
       SELECT 44, "zone_code", "furniture_code", '빨래 돌리기', "cycle_days", 5,
              ARRAY['빨랫감 세탁기에 넣기', '세제 넣기', '시작 버튼 누르기'], 3
         FROM "chore_templates" WHERE "id" = 4
       ON CONFLICT DO NOTHING`,
    );
    await queryRunner.query(
      `UPDATE "chore_templates" SET "name" = '빨래 널기' WHERE "id" = 4`,
    );
    /** 돌리기와 널기는 같은 날 깨어나야 하므로 날짜를 모두 널기에서 복사한다. */
    await queryRunner.query(
      `INSERT INTO "user_chores" ("user_id", "zone_code", "template_id", "furniture_code", "name", "cycle_days", "base_minutes",
                                  "last_done_at", "next_appear_on", "woken_on", "snoozed_until")
       SELECT "user_id", "zone_code", 44, "furniture_code", '빨래 돌리기', "cycle_days", 5,
              "last_done_at", "next_appear_on", "woken_on", "snoozed_until"
         FROM "user_chores" WHERE "template_id" = 4 AND "deleted_at" IS NULL`,
    );
    /** 사용자가 고친 이름은 둔다. */
    await queryRunner.query(
      `UPDATE "user_chores" SET "name" = '빨래 널기' WHERE "template_id" = 4 AND "name" = '빨래 돌리기·널기'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    /** 기록이 가리키는 행은 지울 수 없어서 직접 추가한 집안일로 남긴다. */
    await queryRunner.query(
      `UPDATE "user_chores" SET "template_id" = NULL WHERE "template_id" = 44`,
    );
    await queryRunner.query(`DELETE FROM "chore_templates" WHERE "id" = 44`);
    await queryRunner.query(
      `UPDATE "chore_templates" SET "name" = '빨래 돌리기·널기' WHERE "id" = 4`,
    );
    await queryRunner.query(
      `UPDATE "user_chores" SET "name" = '빨래 돌리기·널기' WHERE "template_id" = 4 AND "name" = '빨래 널기'`,
    );
  }
}

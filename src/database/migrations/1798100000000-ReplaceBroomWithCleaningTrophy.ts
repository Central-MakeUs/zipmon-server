import { MigrationInterface, QueryRunner } from 'typeorm';

/** 시드는 빠진 행을 지우지 않는다. 빗자루가 있는 DB 에서만 트로피로 옮기고, 새 DB 에는 시드가 트로피를 넣는다. */
export class ReplaceBroomWithCleaningTrophy1798100000000 implements MigrationInterface {
  name = 'ReplaceBroomWithCleaningTrophy1798100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "reward_items" ("code", "kind", "name")
       SELECT 'cleaning_trophy', 'cleaning_trophy', '대청소 트로피' FROM "reward_items" WHERE "code" = 'shiny_broom'
       ON CONFLICT DO NOTHING`,
    );
    await queryRunner.query(
      `UPDATE "user_rewards" SET "reward_code" = 'cleaning_trophy' WHERE "reward_code" = 'shiny_broom'`,
    );
    await queryRunner.query(
      `DELETE FROM "reward_items" WHERE "code" = 'shiny_broom'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO "reward_items" ("code", "kind", "name")
       SELECT 'shiny_broom', 'solo_souvenir', '반짝 빗자루' FROM "reward_items" WHERE "code" = 'cleaning_trophy'
       ON CONFLICT DO NOTHING`,
    );
    await queryRunner.query(
      `UPDATE "user_rewards" SET "reward_code" = 'shiny_broom' WHERE "reward_code" = 'cleaning_trophy'`,
    );
    await queryRunner.query(
      `DELETE FROM "reward_items" WHERE "code" = 'cleaning_trophy'`,
    );
  }
}

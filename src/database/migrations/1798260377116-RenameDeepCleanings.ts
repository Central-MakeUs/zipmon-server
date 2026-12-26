import { MigrationInterface, QueryRunner } from 'typeorm';

/** 대청소(deep cleaning)가 집안일과 헷갈리지 않게 이름을 바꾼다. 행은 그대로 남는다. */
export class RenameDeepCleanings1798260377116 implements MigrationInterface {
  name = 'RenameDeepCleanings1798260377116';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cleaning_events" RENAME TO "deep_cleanings"`,
    );
    await queryRunner.query(
      `ALTER SEQUENCE "cleaning_events_id_seq" RENAME TO "deep_cleanings_id_seq"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" RENAME CONSTRAINT "PK_6a492006e09952ce1b0f9ce78fc" TO "PK_c86d8605add03c1c09889cbb1cd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" RENAME CONSTRAINT "FK_aba39ad12d7c31987db247cb5f2" TO "FK_9a95dad150c4df3acaa9ffeae2f"`,
    );
    await queryRunner.query(
      `ALTER INDEX "IDX_285f3f488bee4da80c29875471" RENAME TO "IDX_72696f6a4dde970c74145ab395"`,
    );
    await queryRunner.query(
      `ALTER INDEX "IDX_a42af74e3166d29ceee93d4f30" RENAME TO "IDX_4a4a630a1eb1a2e9521bacd836"`,
    );
    await queryRunner.query(
      `ALTER INDEX "UQ_cleaning_events_user_open" RENAME TO "UQ_deep_cleanings_user_open"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" RENAME COLUMN "cleaning_event_id" TO "deep_cleaning_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" RENAME CONSTRAINT "UQ_18aa6fbaeaf2cfaffdb86567a5f" TO "UQ_3726b3644b90d7234ac16ea0ae8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" RENAME CONSTRAINT "FK_a409af4a344eba09066f92021f4" TO "FK_73210a7cf42743fd7f44f7984cc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ALTER COLUMN "source" TYPE character varying(20)`,
    );
    await queryRunner.query(
      `UPDATE "chore_records" SET "source" = 'deep_cleaning' WHERE "source" = 'cleaning'`,
    );
    await queryRunner.query(`INSERT INTO "reward_items" ("code", "kind", "name")
       SELECT 'deep_cleaning_trophy', 'deep_cleaning_trophy', "name" FROM "reward_items" WHERE "code" = 'cleaning_trophy'
       ON CONFLICT DO NOTHING`);
    await queryRunner.query(
      `UPDATE "user_rewards" SET "reward_code" = 'deep_cleaning_trophy' WHERE "reward_code" = 'cleaning_trophy'`,
    );
    await queryRunner.query(
      `DELETE FROM "reward_items" WHERE "code" = 'cleaning_trophy'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`INSERT INTO "reward_items" ("code", "kind", "name")
       SELECT 'cleaning_trophy', 'cleaning_trophy', "name" FROM "reward_items" WHERE "code" = 'deep_cleaning_trophy'
       ON CONFLICT DO NOTHING`);
    await queryRunner.query(
      `UPDATE "user_rewards" SET "reward_code" = 'cleaning_trophy' WHERE "reward_code" = 'deep_cleaning_trophy'`,
    );
    await queryRunner.query(
      `DELETE FROM "reward_items" WHERE "code" = 'deep_cleaning_trophy'`,
    );
    await queryRunner.query(
      `UPDATE "chore_records" SET "source" = 'cleaning' WHERE "source" = 'deep_cleaning'`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ALTER COLUMN "source" TYPE character varying(12)`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" RENAME CONSTRAINT "FK_73210a7cf42743fd7f44f7984cc" TO "FK_a409af4a344eba09066f92021f4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" RENAME CONSTRAINT "UQ_3726b3644b90d7234ac16ea0ae8" TO "UQ_18aa6fbaeaf2cfaffdb86567a5f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" RENAME COLUMN "deep_cleaning_id" TO "cleaning_event_id"`,
    );
    await queryRunner.query(
      `ALTER INDEX "UQ_deep_cleanings_user_open" RENAME TO "UQ_cleaning_events_user_open"`,
    );
    await queryRunner.query(
      `ALTER INDEX "IDX_4a4a630a1eb1a2e9521bacd836" RENAME TO "IDX_a42af74e3166d29ceee93d4f30"`,
    );
    await queryRunner.query(
      `ALTER INDEX "IDX_72696f6a4dde970c74145ab395" RENAME TO "IDX_285f3f488bee4da80c29875471"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" RENAME CONSTRAINT "FK_9a95dad150c4df3acaa9ffeae2f" TO "FK_aba39ad12d7c31987db247cb5f2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" RENAME CONSTRAINT "PK_c86d8605add03c1c09889cbb1cd" TO "PK_6a492006e09952ce1b0f9ce78fc"`,
    );
    await queryRunner.query(
      `ALTER SEQUENCE "deep_cleanings_id_seq" RENAME TO "cleaning_events_id_seq"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" RENAME TO "cleaning_events"`,
    );
  }
}

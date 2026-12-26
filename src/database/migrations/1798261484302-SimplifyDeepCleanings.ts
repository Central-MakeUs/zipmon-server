import { MigrationInterface, QueryRunner } from 'typeorm';

/** 끝낸 대청소만 남긴다. 한 것이 있는 진행 중인 대청소는 끝낸 것으로 바꾸고, 한 것이 없는 예약·진행 중·취소는 지운다. */
export class SimplifyDeepCleanings1798261484302 implements MigrationInterface {
  name = 'SimplifyDeepCleanings1798261484302';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "deep_cleanings" d WHERE d."status" <> 'finished'
         AND NOT EXISTS (SELECT 1 FROM "chore_records" r WHERE r."deep_cleaning_id" = d."id")`,
    );
    await queryRunner.query(
      `UPDATE "deep_cleanings" d SET "finished_at" = COALESCE(
         (SELECT max(r."done_at") FROM "chore_records" r WHERE r."deep_cleaning_id" = d."id"), d."updated_at")
       WHERE d."finished_at" IS NULL`,
    );
    await queryRunner.query(`DROP INDEX "UQ_deep_cleanings_user_open"`);
    await queryRunner.query(`DROP INDEX "IDX_4a4a630a1eb1a2e9521bacd836"`);
    await queryRunner.query(`DROP INDEX "IDX_72696f6a4dde970c74145ab395"`);
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" DROP COLUMN "scheduled_at", DROP COLUMN "status", DROP COLUMN "started_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" ALTER COLUMN "finished_at" SET NOT NULL`,
    );
    /** 이미 있는 행에는 요청 id 가 없어서 새로 만들어 채운다. */
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" ADD "request_id" uuid NOT NULL DEFAULT gen_random_uuid()`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" ALTER COLUMN "request_id" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" ADD CONSTRAINT "UQ_4caff379f7e2ab5f5215f0e0c15" UNIQUE ("user_id", "request_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" DROP CONSTRAINT "UQ_4caff379f7e2ab5f5215f0e0c15"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" DROP COLUMN "request_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" ALTER COLUMN "finished_at" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" ADD "scheduled_at" TIMESTAMP WITH TIME ZONE, ADD "started_at" TIMESTAMP WITH TIME ZONE,
         ADD "status" character varying(12) NOT NULL DEFAULT 'finished'`,
    );
    await queryRunner.query(
      `ALTER TABLE "deep_cleanings" ALTER COLUMN "status" DROP DEFAULT`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4a4a630a1eb1a2e9521bacd836" ON "deep_cleanings" ("user_id", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_72696f6a4dde970c74145ab395" ON "deep_cleanings" ("user_id", "finished_at")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_deep_cleanings_user_open" ON "deep_cleanings" ("user_id") WHERE "status" IN ('scheduled', 'in_progress')`,
    );
  }
}

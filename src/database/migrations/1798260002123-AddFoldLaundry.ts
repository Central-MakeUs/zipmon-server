import { MigrationInterface, QueryRunner } from 'typeorm';

/** 주기 없는 집안일(빨래 개기)을 받는다. 뺀 기본 집안일(6·18번)은 시드가 지우지 않아서 여기서 지우고, 고른 사용자에게는 직접 추가한 집안일로 남긴다. */
export class AddFoldLaundry1798260002123 implements MigrationInterface {
  name = 'AddFoldLaundry1798260002123';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chore_templates" ADD "follows_template_id" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" ALTER COLUMN "cycle_days" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ALTER COLUMN "cycle_days" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ALTER COLUMN "next_appear_on" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" ADD CONSTRAINT "FK_8a14966611daac8c154b9ffa092" FOREIGN KEY ("follows_template_id") REFERENCES "chore_templates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `UPDATE "user_chores" SET "template_id" = NULL WHERE "template_id" IN (6, 18)`,
    );
    await queryRunner.query(
      `DELETE FROM "chore_templates" WHERE "id" IN (6, 18)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    /** 주기 없는 행은 빨래 돌리기의 주기를 넣는다. 지운 기본 집안일은 되돌린 코드의 시드가 다시 넣는다. */
    await queryRunner.query(
      `UPDATE "chore_templates" SET "cycle_days" = 5 WHERE "cycle_days" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "user_chores" SET "cycle_days" = 5 WHERE "cycle_days" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "user_chores" SET "next_appear_on" = CURRENT_DATE WHERE "next_appear_on" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" DROP CONSTRAINT "FK_8a14966611daac8c154b9ffa092"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ALTER COLUMN "next_appear_on" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ALTER COLUMN "cycle_days" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" ALTER COLUMN "cycle_days" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" DROP COLUMN "follows_template_id"`,
    );
  }
}

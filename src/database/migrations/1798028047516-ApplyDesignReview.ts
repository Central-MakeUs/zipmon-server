import { MigrationInterface, QueryRunner } from 'typeorm';

export class ApplyDesignReview1798028047516 implements MigrationInterface {
  name = 'ApplyDesignReview1798028047516';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "weekly_bosses" DROP CONSTRAINT "FK_848c32a987b1f211ab6421a8720"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" DROP CONSTRAINT "FK_40e6f8cb451247b4f64dba17228"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cleaning_events" DROP CONSTRAINT "FK_aba39ad12d7c31987db247cb5f2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" DROP CONSTRAINT "FK_6c37f97e75712f59434decbb64d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "push_logs" DROP CONSTRAINT "FK_bce2eb30b3d3ace85e9894d108b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" DROP CONSTRAINT "FK_28bd79e1b3f7c1168f0904ce241"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_rewards" DROP CONSTRAINT "FK_cc6556a0f2fe56932c9187240de"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_sections" DROP CONSTRAINT "FK_3b2d4bb04ecbe5f0fc7c0801a63"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."UQ_cleaning_events_user_in_progress"`,
    );
    await queryRunner.query(`ALTER TABLE "users" ADD "last_picked_on" date`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD "apple_refresh_token" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ADD "request_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" ADD "installation_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" ADD CONSTRAINT "UQ_6af80898d2c6b1a4bc6ee48b5be" UNIQUE ("installation_id")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_user_chores_user_template_active" ON "user_chores" ("user_id", "template_id") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_cleaning_events_user_open" ON "cleaning_events" ("user_id") WHERE "status" IN ('scheduled', 'in_progress')`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ADD CONSTRAINT "UQ_13ff5ff4a2e2f2ba53cad1c94b7" UNIQUE ("user_id", "request_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "weekly_bosses" ADD CONSTRAINT "FK_848c32a987b1f211ab6421a8720" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ADD CONSTRAINT "FK_40e6f8cb451247b4f64dba17228" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cleaning_events" ADD CONSTRAINT "FK_aba39ad12d7c31987db247cb5f2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ADD CONSTRAINT "FK_6c37f97e75712f59434decbb64d" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "push_logs" ADD CONSTRAINT "FK_bce2eb30b3d3ace85e9894d108b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" ADD CONSTRAINT "FK_28bd79e1b3f7c1168f0904ce241" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_rewards" ADD CONSTRAINT "FK_cc6556a0f2fe56932c9187240de" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_sections" ADD CONSTRAINT "FK_3b2d4bb04ecbe5f0fc7c0801a63" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_sections" DROP CONSTRAINT "FK_3b2d4bb04ecbe5f0fc7c0801a63"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_rewards" DROP CONSTRAINT "FK_cc6556a0f2fe56932c9187240de"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" DROP CONSTRAINT "FK_28bd79e1b3f7c1168f0904ce241"`,
    );
    await queryRunner.query(
      `ALTER TABLE "push_logs" DROP CONSTRAINT "FK_bce2eb30b3d3ace85e9894d108b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" DROP CONSTRAINT "FK_6c37f97e75712f59434decbb64d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cleaning_events" DROP CONSTRAINT "FK_aba39ad12d7c31987db247cb5f2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" DROP CONSTRAINT "FK_40e6f8cb451247b4f64dba17228"`,
    );
    await queryRunner.query(
      `ALTER TABLE "weekly_bosses" DROP CONSTRAINT "FK_848c32a987b1f211ab6421a8720"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" DROP CONSTRAINT "UQ_13ff5ff4a2e2f2ba53cad1c94b7"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."UQ_cleaning_events_user_open"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."UQ_user_chores_user_template_active"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" DROP CONSTRAINT "UQ_6af80898d2c6b1a4bc6ee48b5be"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" DROP COLUMN "installation_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" DROP COLUMN "request_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "apple_refresh_token"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "last_picked_on"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_cleaning_events_user_in_progress" ON "cleaning_events" ("user_id") WHERE ((status)::text = 'in_progress'::text)`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_sections" ADD CONSTRAINT "FK_3b2d4bb04ecbe5f0fc7c0801a63" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_rewards" ADD CONSTRAINT "FK_cc6556a0f2fe56932c9187240de" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" ADD CONSTRAINT "FK_28bd79e1b3f7c1168f0904ce241" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "push_logs" ADD CONSTRAINT "FK_bce2eb30b3d3ace85e9894d108b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ADD CONSTRAINT "FK_6c37f97e75712f59434decbb64d" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cleaning_events" ADD CONSTRAINT "FK_aba39ad12d7c31987db247cb5f2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ADD CONSTRAINT "FK_40e6f8cb451247b4f64dba17228" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "weekly_bosses" ADD CONSTRAINT "FK_848c32a987b1f211ab6421a8720" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}

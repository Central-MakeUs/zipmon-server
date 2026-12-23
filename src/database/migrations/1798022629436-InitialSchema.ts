import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1798022629436 implements MigrationInterface {
  name = 'InitialSchema1798022629436';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "auth_provider" character varying(10) NOT NULL, "provider_uid" character varying(255) NOT NULL, "nickname" character varying(10), "avatar_no" smallint NOT NULL DEFAULT '1', "timezone" character varying(40) NOT NULL DEFAULT 'Asia/Seoul', "onboarded_at" TIMESTAMP WITH TIME ZONE, "first_kill_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_ad02a1be8707004cb805a4b5023" UNIQUE ("nickname"), CONSTRAINT "UQ_368e90ec5e487fa305ab2ce6ee3" UNIQUE ("auth_provider", "provider_uid"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "refresh_tokens" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "token_hash" character(64) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "UQ_a7838d2ba25be1342091b6695f1" UNIQUE ("token_hash"), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3ddc983c5f7bcf132fd8732c3f" ON "refresh_tokens" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "weekly_bosses" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "week_start" date NOT NULL, "total_cells" smallint NOT NULL, "status" character varying(10) NOT NULL DEFAULT 'active', "defeated_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_af7bf7b3ef7ece721822171dc8e" UNIQUE ("user_id", "week_start"), CONSTRAINT "PK_d1b820f55c4a80195012b7a5085" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "monster_types" ("code" character varying(20) NOT NULL, "name" character varying(20) NOT NULL, CONSTRAINT "PK_7dd3eed84dc2214b0e621cb574c" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "sections" ("code" character varying(20) NOT NULL, "monster_type_code" character varying(20) NOT NULL, "name" character varying(20) NOT NULL, "sort" smallint NOT NULL, CONSTRAINT "PK_8abcae323050fbeb87150c6f78f" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "zones" ("code" character varying(20) NOT NULL, "section_code" character varying(20) NOT NULL, "name" character varying(20) NOT NULL, "monster_color" character varying(20) NOT NULL, "sort" smallint NOT NULL, CONSTRAINT "PK_86b75386fa58bba36cce8754fe7" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "furniture" ("code" character varying(30) NOT NULL, "zone_code" character varying(20) NOT NULL, "name" character varying(30) NOT NULL, "stand_order" smallint, CONSTRAINT "PK_dbc81e52e30fe0bc38481a9b450" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "chore_templates" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "zone_code" character varying(20) NOT NULL, "furniture_code" character varying(30), "name" character varying(30) NOT NULL, "cycle_days" smallint NOT NULL, "base_minutes" smallint NOT NULL, "steps" text array NOT NULL, "sort" smallint NOT NULL, CONSTRAINT "CHK_a8c4bb928b586e82f1ebc0095e" CHECK ("cycle_days" BETWEEN 1 AND 90), CONSTRAINT "PK_036e60658f8a9756f5a6f7ff421" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_chores" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "zone_code" character varying(20) NOT NULL, "template_id" integer, "furniture_code" character varying(30), "name" character varying(30) NOT NULL, "cycle_days" smallint NOT NULL, "base_minutes" smallint NOT NULL, "custom_steps" text array, "last_done_at" TIMESTAMP WITH TIME ZONE, "next_appear_on" date NOT NULL, "woken_on" date, "snoozed_until" date, "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "CHK_8b14e45e93eb9ca85c45d28490" CHECK ("cycle_days" BETWEEN 1 AND 90), CONSTRAINT "PK_2599de370ccd393cabe1c718567" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_43ec21d4f4e02448a0e572edcc" ON "user_chores" ("user_id", "zone_code") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_3c1c97df15d8f51e4351f7b9bb" ON "user_chores" ("user_id", "next_appear_on") `,
    );
    await queryRunner.query(
      `CREATE TABLE "cleaning_events" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "scheduled_at" TIMESTAMP WITH TIME ZONE, "status" character varying(12) NOT NULL, "started_at" TIMESTAMP WITH TIME ZONE, "finished_at" TIMESTAMP WITH TIME ZONE, "chore_ids" integer array NOT NULL, CONSTRAINT "PK_6a492006e09952ce1b0f9ce78fc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_cleaning_events_user_in_progress" ON "cleaning_events" ("user_id") WHERE "status" = 'in_progress'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_285f3f488bee4da80c29875471" ON "cleaning_events" ("user_id", "finished_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a42af74e3166d29ceee93d4f30" ON "cleaning_events" ("user_id", "status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "chore_records" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "user_chore_id" integer NOT NULL, "source" character varying(12) NOT NULL, "cleaning_event_id" integer, "done_at" TIMESTAMP WITH TIME ZONE NOT NULL, "duration_sec" integer, "prev_next_appear_on" date, CONSTRAINT "UQ_18aa6fbaeaf2cfaffdb86567a5f" UNIQUE ("cleaning_event_id", "user_chore_id"), CONSTRAINT "PK_4b1b272e2fca53e29e573ede603" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1dca22ebe8cce550ffcfe99259" ON "chore_records" ("user_id", "done_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_accbc7c50a5805d09be0d1b736" ON "chore_records" ("user_chore_id", "done_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "push_logs" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "type" character varying(30) NOT NULL, "sent_on" date NOT NULL, "body" character varying(200) NOT NULL, "sent_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "UQ_543199610d93111c07415797660" UNIQUE ("user_id", "type", "sent_on"), CONSTRAINT "PK_ddb97dad55005fcdac41f87c33b" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_devices" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "platform" character varying(10) NOT NULL, "push_token" character varying(255) NOT NULL, "push_on" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_c74f9dcb05772e4b9dea80d3a41" UNIQUE ("push_token"), CONSTRAINT "PK_c9e7e648903a9e537347aba4371" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_28bd79e1b3f7c1168f0904ce24" ON "user_devices" ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "reward_items" ("code" character varying(30) NOT NULL, "kind" character varying(20) NOT NULL, "name" character varying(30) NOT NULL, CONSTRAINT "PK_fbc7830539fb08a115a3a802e8a" PRIMARY KEY ("code"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_rewards" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "reward_code" character varying(30) NOT NULL, "earned_period" character varying(10) NOT NULL, "earned_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "UQ_566722b7badb23fc1d8749bbdc3" UNIQUE ("user_id", "reward_code", "earned_period"), CONSTRAINT "PK_86078010f64a891601beef7c54f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_sections" ("id" SERIAL NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" integer NOT NULL, "section_code" character varying(20) NOT NULL, CONSTRAINT "UQ_885da76cd53699a28a4a9a5e00e" UNIQUE ("user_id", "section_code"), CONSTRAINT "PK_1588d219d2570b151d12df60387" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "weekly_bosses" ADD CONSTRAINT "FK_848c32a987b1f211ab6421a8720" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "sections" ADD CONSTRAINT "FK_33499889951153f739d3e83d867" FOREIGN KEY ("monster_type_code") REFERENCES "monster_types"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "zones" ADD CONSTRAINT "FK_c7a2626458c1e8ee3e839447c4d" FOREIGN KEY ("section_code") REFERENCES "sections"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "furniture" ADD CONSTRAINT "FK_691e2f4fab855cfee89c4061518" FOREIGN KEY ("zone_code") REFERENCES "zones"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" ADD CONSTRAINT "FK_c87d65f5fc4465a11034854417c" FOREIGN KEY ("zone_code") REFERENCES "zones"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" ADD CONSTRAINT "FK_7dc6870b8a4e70179a54bd4ed8b" FOREIGN KEY ("furniture_code") REFERENCES "furniture"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ADD CONSTRAINT "FK_40e6f8cb451247b4f64dba17228" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ADD CONSTRAINT "FK_90f89c55382d6f10c4a98d19c0d" FOREIGN KEY ("zone_code") REFERENCES "zones"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ADD CONSTRAINT "FK_6c9713c9476097fb110aff73e34" FOREIGN KEY ("template_id") REFERENCES "chore_templates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" ADD CONSTRAINT "FK_c1797e9c5923fd727ffce582a6f" FOREIGN KEY ("furniture_code") REFERENCES "furniture"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "cleaning_events" ADD CONSTRAINT "FK_aba39ad12d7c31987db247cb5f2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ADD CONSTRAINT "FK_6c37f97e75712f59434decbb64d" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ADD CONSTRAINT "FK_92fcaf41dadaa75c074d3bfb095" FOREIGN KEY ("user_chore_id") REFERENCES "user_chores"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" ADD CONSTRAINT "FK_a409af4a344eba09066f92021f4" FOREIGN KEY ("cleaning_event_id") REFERENCES "cleaning_events"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "push_logs" ADD CONSTRAINT "FK_bce2eb30b3d3ace85e9894d108b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" ADD CONSTRAINT "FK_28bd79e1b3f7c1168f0904ce241" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_rewards" ADD CONSTRAINT "FK_cc6556a0f2fe56932c9187240de" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_rewards" ADD CONSTRAINT "FK_8056b9ab6b829b39d6351b9ce4c" FOREIGN KEY ("reward_code") REFERENCES "reward_items"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_sections" ADD CONSTRAINT "FK_3b2d4bb04ecbe5f0fc7c0801a63" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_sections" ADD CONSTRAINT "FK_ea3fc8b213b88c2de1bf7020310" FOREIGN KEY ("section_code") REFERENCES "sections"("code") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_sections" DROP CONSTRAINT "FK_ea3fc8b213b88c2de1bf7020310"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_sections" DROP CONSTRAINT "FK_3b2d4bb04ecbe5f0fc7c0801a63"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_rewards" DROP CONSTRAINT "FK_8056b9ab6b829b39d6351b9ce4c"`,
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
      `ALTER TABLE "chore_records" DROP CONSTRAINT "FK_a409af4a344eba09066f92021f4"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" DROP CONSTRAINT "FK_92fcaf41dadaa75c074d3bfb095"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_records" DROP CONSTRAINT "FK_6c37f97e75712f59434decbb64d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cleaning_events" DROP CONSTRAINT "FK_aba39ad12d7c31987db247cb5f2"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" DROP CONSTRAINT "FK_c1797e9c5923fd727ffce582a6f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" DROP CONSTRAINT "FK_6c9713c9476097fb110aff73e34"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" DROP CONSTRAINT "FK_90f89c55382d6f10c4a98d19c0d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_chores" DROP CONSTRAINT "FK_40e6f8cb451247b4f64dba17228"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" DROP CONSTRAINT "FK_7dc6870b8a4e70179a54bd4ed8b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chore_templates" DROP CONSTRAINT "FK_c87d65f5fc4465a11034854417c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "furniture" DROP CONSTRAINT "FK_691e2f4fab855cfee89c4061518"`,
    );
    await queryRunner.query(
      `ALTER TABLE "zones" DROP CONSTRAINT "FK_c7a2626458c1e8ee3e839447c4d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sections" DROP CONSTRAINT "FK_33499889951153f739d3e83d867"`,
    );
    await queryRunner.query(
      `ALTER TABLE "weekly_bosses" DROP CONSTRAINT "FK_848c32a987b1f211ab6421a8720"`,
    );
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4"`,
    );
    await queryRunner.query(`DROP TABLE "user_sections"`);
    await queryRunner.query(`DROP TABLE "user_rewards"`);
    await queryRunner.query(`DROP TABLE "reward_items"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_28bd79e1b3f7c1168f0904ce24"`,
    );
    await queryRunner.query(`DROP TABLE "user_devices"`);
    await queryRunner.query(`DROP TABLE "push_logs"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_accbc7c50a5805d09be0d1b736"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_1dca22ebe8cce550ffcfe99259"`,
    );
    await queryRunner.query(`DROP TABLE "chore_records"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a42af74e3166d29ceee93d4f30"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_285f3f488bee4da80c29875471"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."UQ_cleaning_events_user_in_progress"`,
    );
    await queryRunner.query(`DROP TABLE "cleaning_events"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3c1c97df15d8f51e4351f7b9bb"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_43ec21d4f4e02448a0e572edcc"`,
    );
    await queryRunner.query(`DROP TABLE "user_chores"`);
    await queryRunner.query(`DROP TABLE "chore_templates"`);
    await queryRunner.query(`DROP TABLE "furniture"`);
    await queryRunner.query(`DROP TABLE "zones"`);
    await queryRunner.query(`DROP TABLE "sections"`);
    await queryRunner.query(`DROP TABLE "monster_types"`);
    await queryRunner.query(`DROP TABLE "weekly_bosses"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_3ddc983c5f7bcf132fd8732c3f"`,
    );
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}

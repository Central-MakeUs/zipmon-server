import { MigrationInterface, QueryRunner } from 'typeorm';

/** 이미 있는 구역에 시드와 같은 값을 채운 뒤 NOT NULL 로 바꾼다. */
export class AddZoneMonsterDesign1798372000000 implements MigrationInterface {
  name = 'AddZoneMonsterDesign1798372000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "zones" ADD "monster_design" character varying(10)`,
    );
    await queryRunner.query(
      `UPDATE "zones" SET "monster_design" = CASE WHEN "code" IN
         ('living_floor', 'living_closet', 'living_window', 'kitchen_fridge', 'kitchen_stove', 'bath_basin', 'bath_floor')
       THEN 'b' ELSE 'a' END`,
    );
    await queryRunner.query(
      `ALTER TABLE "zones" ALTER COLUMN "monster_design" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "zones" DROP COLUMN "monster_design"`);
  }
}

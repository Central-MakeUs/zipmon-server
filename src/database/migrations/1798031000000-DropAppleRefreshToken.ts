import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropAppleRefreshToken1798031000000 implements MigrationInterface {
  name = 'DropAppleRefreshToken1798031000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "apple_refresh_token"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "apple_refresh_token" text`,
    );
  }
}

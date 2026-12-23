import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropDeviceInstallationId1798030000000 implements MigrationInterface {
  name = 'DropDeviceInstallationId1798030000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_devices" DROP CONSTRAINT "UQ_6af80898d2c6b1a4bc6ee48b5be"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" DROP COLUMN "installation_id"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_devices" ADD "installation_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_devices" ADD CONSTRAINT "UQ_6af80898d2c6b1a4bc6ee48b5be" UNIQUE ("installation_id")`,
    );
  }
}

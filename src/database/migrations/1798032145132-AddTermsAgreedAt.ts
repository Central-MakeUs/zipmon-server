import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTermsAgreedAt1798032145132 implements MigrationInterface {
  name = 'AddTermsAgreedAt1798032145132';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "terms_agreed_at" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "terms_agreed_at"`,
    );
  }
}

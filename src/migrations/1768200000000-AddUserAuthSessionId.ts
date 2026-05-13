import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserAuthSessionId1768200000000 implements MigrationInterface {
  name = 'AddUserAuthSessionId1768200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "authSessionId" uuid`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "authSessionId"`);
  }
}

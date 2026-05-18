import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1779116321082 implements MigrationInterface {
    name = 'AutoMigration1779116321082'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "payment_forms" ADD "replicated_from_id" uuid`);
        await queryRunner.query(`ALTER TABLE "payment_forms" ADD "replicated_from_store_id" uuid`);
        await queryRunner.query(`ALTER TABLE "payment_plans" ADD "replicated_from_id" uuid`);
        await queryRunner.query(`ALTER TABLE "payment_plans" ADD "replicated_from_store_id" uuid`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_payment_forms_store_replicated_from" ON "payment_forms" ("store_id", "replicated_from_id", "replicated_from_store_id") WHERE "replicated_from_id" IS NOT NULL AND "replicated_from_store_id" IS NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_payment_plans_store_replicated_from" ON "payment_plans" ("store_id", "replicated_from_id", "replicated_from_store_id") WHERE "replicated_from_id" IS NOT NULL AND "replicated_from_store_id" IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."UQ_payment_plans_store_replicated_from"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_payment_forms_store_replicated_from"`);
        await queryRunner.query(`ALTER TABLE "payment_plans" DROP COLUMN "replicated_from_store_id"`);
        await queryRunner.query(`ALTER TABLE "payment_plans" DROP COLUMN "replicated_from_id"`);
        await queryRunner.query(`ALTER TABLE "payment_forms" DROP COLUMN "replicated_from_store_id"`);
        await queryRunner.query(`ALTER TABLE "payment_forms" DROP COLUMN "replicated_from_id"`);
    }

}

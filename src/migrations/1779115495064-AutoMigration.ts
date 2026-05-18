import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1779115495064 implements MigrationInterface {
    name = 'AutoMigration1779115495064'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "categories" ADD "replicated_from_id" uuid`);
        await queryRunner.query(`ALTER TABLE "categories" ADD "replicated_from_store_id" uuid`);
        await queryRunner.query(`ALTER TABLE "products" ADD "replicated_from_id" uuid`);
        await queryRunner.query(`ALTER TABLE "products" ADD "replicated_from_store_id" uuid`);
        await queryRunner.query(`ALTER TABLE "customers" ADD "replicated_from_id" uuid`);
        await queryRunner.query(`ALTER TABLE "customers" ADD "replicated_from_store_id" uuid`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_categories_store_replicated_from" ON "categories" ("store_id", "replicated_from_id", "replicated_from_store_id") WHERE "replicated_from_id" IS NOT NULL AND "replicated_from_store_id" IS NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_products_store_replicated_from" ON "products" ("store_id", "replicated_from_id", "replicated_from_store_id") WHERE "replicated_from_id" IS NOT NULL AND "replicated_from_store_id" IS NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_customers_store_replicated_from" ON "customers" ("storeId", "replicated_from_id", "replicated_from_store_id") WHERE "replicated_from_id" IS NOT NULL AND "replicated_from_store_id" IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."UQ_customers_store_replicated_from"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_products_store_replicated_from"`);
        await queryRunner.query(`DROP INDEX "public"."UQ_categories_store_replicated_from"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN "replicated_from_store_id"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN "replicated_from_id"`);
        await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "replicated_from_store_id"`);
        await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "replicated_from_id"`);
        await queryRunner.query(`ALTER TABLE "categories" DROP COLUMN "replicated_from_store_id"`);
        await queryRunner.query(`ALTER TABLE "categories" DROP COLUMN "replicated_from_id"`);
    }

}

import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1778720571095 implements MigrationInterface {
    name = 'AutoMigration1778720571095'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "store_config" ADD "offers_delivery" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "store_config" ADD "storefront_new_order_sound" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`CREATE TYPE "public"."orders_fulfillment_enum" AS ENUM('pickup', 'delivery')`);
        await queryRunner.query(`ALTER TABLE "orders" ADD "fulfillment" "public"."orders_fulfillment_enum" NOT NULL DEFAULT 'pickup'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN "fulfillment"`);
        await queryRunner.query(`DROP TYPE "public"."orders_fulfillment_enum"`);
        await queryRunner.query(`ALTER TABLE "store_config" DROP COLUMN "storefront_new_order_sound"`);
        await queryRunner.query(`ALTER TABLE "store_config" DROP COLUMN "offers_delivery"`);
    }

}

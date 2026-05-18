import { Category } from "@/categories/entities/category.entity";
import { ProductVariant } from "@/product-variants/entities/product-variant.entity";
import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity("products")
@Index("IDX_products_store_fiscal_fingerprint", ["store", "fiscalFingerprint"])
@Index("UQ_products_store_ean", ["store", "ean"], {
    unique: true,
    where: `"ean" IS NOT NULL`,
})
@Index("UQ_products_store_supplier_code", ["store", "supplierTaxId", "supplierProductCode"], {
    unique: true,
    where: `"supplier_tax_id" IS NOT NULL AND "supplier_product_code" IS NOT NULL`,
})
@Index("UQ_products_store_replicated_from", ["store", "replicatedFromId", "replicatedFromStoreId"], {
    unique: true,
    where: `"replicated_from_id" IS NOT NULL AND "replicated_from_store_id" IS NOT NULL`,
})
export class Product {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Store, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "store_id" })
    store: Store;

    @ManyToOne(() => Category)
    @JoinColumn({ name: "category_id" })
    category: Category;

    @Column({ type: "varchar", length: 150 })
    name: string;

    @Column({ type: "text", nullable: true })
    description: string | null;

    @Column({ type: "varchar", length: 100, unique: true, nullable: true })
    barCode: string | null;

    @Column({ type: "varchar", length: 20, nullable: true })
    ean: string | null;

    @Column({ name: "supplier_tax_id", type: "varchar", length: 20, nullable: true })
    supplierTaxId: string | null;

    @Column({ name: "supplier_product_code", type: "varchar", length: 100, nullable: true })
    supplierProductCode: string | null;

    @Column({ type: "varchar", length: 20, nullable: true })
    ncm: string | null;

    @Column({ name: "commercial_unit", type: "varchar", length: 10, nullable: true })
    commercialUnit: string | null;

    @Column({ name: "normalized_name", type: "varchar", length: 200, nullable: true })
    normalizedName: string | null;

    @Column({ name: "fiscal_fingerprint", type: "varchar", length: 64, nullable: true })
    fiscalFingerprint: string | null;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    price: number;

    @Column({ type: "int", default: 0 })
    stock: number;

    @Column({ type: "int", default: 0 })
    minimumStock: number;

    @Column({ type: "boolean", default: true })
    active: boolean;

    @Column({ name: "show_price_in_catalog", type: "boolean", default: true })
    showPriceInCatalog: boolean;

    @Column({ name: "validate_stock", type: "boolean", default: true })
    validateStock: boolean;

    @Column({ type: "text", nullable: true })
    imageUrl: string | null;

    @Column({ type: "text", nullable: true })
    imagePublicId: string | null;

    @Column("simple-array", { nullable: true })
    images: string[];

    @Column({ name: "replicated_from_id", type: "uuid", nullable: true })
    replicatedFromId: string | null;

    @Column({ name: "replicated_from_store_id", type: "uuid", nullable: true })
    replicatedFromStoreId: string | null;

    @OneToMany(() => ProductVariant, (variant) => variant.product)
    variants?: ProductVariant[];

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

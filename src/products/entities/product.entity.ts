import { Category } from "@/categories/entities/category.entity";
import { ProductVariant } from "@/product-variants/entities/product-variant.entity";
import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity("products")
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
    description: string;

    @Column({ type: "varchar", length: 100, nullable: true })
    barCode: string;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    price: number;

    @Column({ type: "int", default: 0 })
    stock: number;

    @Column({ type: "int", default: 0 })
    minimumStock: number;

    @Column({ type: "boolean", default: true })
    active: boolean;

    @Column({ type: "text", nullable: true })
    imageUrl: string;

    @Column({ type: "text", nullable: true })
    imagePublicId: string;

    @Column("simple-array", { nullable: true })
    images: string[];

    @OneToMany(() => ProductVariant, (variant) => variant.product)
    variants?: ProductVariant[];

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

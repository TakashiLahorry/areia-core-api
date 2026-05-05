import { Product } from "@/products/entities/product.entity";
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("product_variants")
export class ProductVariant {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Product, (product) => product.variants, { cascade: true, onDelete: "CASCADE" })
    product: Product;

    @Column({ type: "varchar", length: 100 })
    name: string;

    @Column({ type: "varchar", length: 100, nullable: true })
    barCode: string;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    price: number;

    @Column({ type: "integer", default: 0 })
    stock: number;

    @Column({ type: "text", nullable: true })
    imageUrl: string;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

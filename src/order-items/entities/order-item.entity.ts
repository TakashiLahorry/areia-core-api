import { Order } from "@/orders/entities/order.entity";
import { ProductVariant } from "@/product-variants/entities/product-variant.entity";
import { Product } from "@/products/entities/product.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("order_items")
export class OrderItem {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Order, order => order.items, { nullable: false, onDelete: "CASCADE" })
    @JoinColumn({ name: "order_id" })
    order: Order;

    @ManyToOne(() => Product, { nullable: false, onDelete: "CASCADE" })
    @JoinColumn({ name: "product_id" })
    product: Product;

    @ManyToOne(() => ProductVariant, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "variant_id" })
    variant?: ProductVariant;

    @Column({ type: "integer" })
    quantity: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    unitPrice: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    total: number;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

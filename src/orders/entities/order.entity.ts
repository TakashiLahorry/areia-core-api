import { Customer } from "@/customers/entities/customer.entity";
import { OrderItem } from "@/order-items/entities/order-item.entity";
import { PaymentPlan } from "@/payment_plans/entities/payment_plan.entity";
import { Store } from "@/stores/entities/store.entity";
import { User } from "@/users/entities/user.entity";
import { OrderChannel, OrderFulfillment, OrderStatus } from "@/types/enums/order.enum";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity("orders")
export class Order {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ type: "varchar", length: 150, unique: true })
    code: string;

    @ManyToOne(() => Store, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "store_id" })
    store: Store;

    @ManyToOne(() => Customer)
    @JoinColumn({ name: "customer_id" })
    customer: Customer;

    @ManyToOne(() => PaymentPlan, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "payment_plan_id" })
    paymentPlan: PaymentPlan | null;

    @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "seller_id" })
    seller: User | null;

    @Column({ type: "enum", enum: OrderStatus, default: OrderStatus.PENDING })
    status: OrderStatus;

    @Column({ type: "enum", enum: OrderChannel })
    channel: OrderChannel;

    @Column({
        type: "enum",
        enum: OrderFulfillment,
        default: OrderFulfillment.PICKUP,
    })
    fulfillment: OrderFulfillment;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    subtotal: number;

    @Column({ type: "enum", enum: ["percentage", "fixed"], default: "fixed" })
    discountType: "percentage" | "fixed";

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    discount: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    total: number;

    @Column({
        name: "delivery_fee",
        type: "decimal",
        precision: 10,
        scale: 2,
        default: 0,
    })
    deliveryFee: number;

    @OneToMany(() => OrderItem, items => items.order)
    items: OrderItem[];

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

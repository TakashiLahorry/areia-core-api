import { Order } from "@/orders/entities/order.entity";
import { PaymentInfo } from "@/payment-infos/entities/payment-info.entity";
import { Column, Entity, JoinColumn, OneToMany, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("payments")
export class Payment {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @OneToOne(() => Order, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "order_id" })
    order: Order;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    totalPayable: number;

    @Column({ type: "enum", enum: ["percentage", "fixed"], default: "fixed" })
    discountType: "percentage" | "fixed";

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    discount: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    totalPaid: number;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    change: number;

    @OneToMany(() => PaymentInfo, (paymentInfo) => paymentInfo.payment)
    paymentInfos: PaymentInfo[];

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

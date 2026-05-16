import { AccountsReceivable } from "@/accounts_receivable/entities/accounts_receivable.entity";
import { AccountsReceivableInfo } from "@/accounts_receivable_info/entities/accounts_receivable_info.entity";
import { Order } from "@/orders/entities/order.entity";
import { PaymentInfo } from "@/payment-infos/entities/payment-info.entity";
import { User } from "@/users/entities/user.entity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("payments")
export class Payment {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @OneToOne(() => Order, { cascade: true, onDelete: "CASCADE", nullable: true })
    @JoinColumn({ name: "order_id" })
    order: Order | null;

    @ManyToOne(() => AccountsReceivable, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "accounts_receivable_id" })
    accountsReceivable: AccountsReceivable | null;

    @ManyToOne(() => AccountsReceivableInfo, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "accounts_receivable_info_id" })
    accountsReceivableInfo: AccountsReceivableInfo | null;

    @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "received_by_id" })
    receivedBy: User | null;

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

    @Column({ type: "varchar", length: 50, nullable: true })
    gatewayProvider: string | null;

    @Column({ type: "varchar", length: 100, nullable: true })
    gatewayPaymentId: string | null;

    @Column({ type: "text", nullable: true })
    gatewayExternalReference: string | null;

    @Column({ type: "varchar", length: 50, nullable: true })
    gatewayStatus: string | null;

    @Column({ type: "timestamp with time zone", nullable: true })
    gatewayPaidAt: Date | null;

    @OneToMany(() => PaymentInfo, (paymentInfo) => paymentInfo.payment)
    paymentInfos: PaymentInfo[];

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

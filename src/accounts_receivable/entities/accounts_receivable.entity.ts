import { AccountsReceivableInfo } from "@/accounts_receivable_info/entities/accounts_receivable_info.entity";
import { Customer } from "@/customers/entities/customer.entity";
import { Order } from "@/orders/entities/order.entity";
import { PaymentPlan } from "@/payment_plans/entities/payment_plan.entity";
import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity("accounts_receivable")
export class AccountsReceivable {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Store, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "store_id" })
    store: Store;

    @ManyToOne(() => Order, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "order_id" })
    order: Order;

    @ManyToOne(() => Customer, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "customer_id" })
    customer: Customer;

    @ManyToOne(() => PaymentPlan, { onDelete: "SET NULL" })
    @JoinColumn({ name: "payment_plan_id" })
    paymentPlan: PaymentPlan;

    @Column({ type: "integer", default: 1 })
    installments: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    amount: number;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    discount: number;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    downPaymentAmount: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    totalAmount: number;

    @OneToMany(() => AccountsReceivableInfo, (accounts_receivable_info) => accounts_receivable_info.accounts_receivable)
    accounts_receivable_info: AccountsReceivableInfo[];

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

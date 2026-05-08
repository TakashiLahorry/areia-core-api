import { AccountsReceivable } from "@/accounts_receivable/entities/accounts_receivable.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("accounts_receivable_info")
export class AccountsReceivableInfo {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(
        () => AccountsReceivable,
        (accounts_receivable) => accounts_receivable.accounts_receivable_info,
        { onDelete: "CASCADE" },
    )
    @JoinColumn({ name: "accounts_receivable_id" })
    accounts_receivable: AccountsReceivable;

    @Column({ type: "integer" })
    installment: number;

    @Column({ type: "timestamp with time zone" })
    dueDate: Date;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    amount: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    penaltyFee: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    interestFee: number;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    totalAmount: number;

    @Column({ type: "enum", enum: ["pending", "paid", "overdue"], default: "pending" })
    status: "pending" | "paid" | "overdue";

    @Column({ type: "timestamp with time zone", nullable: true })
    paymentDate: Date | null;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

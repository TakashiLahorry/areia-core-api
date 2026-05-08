import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("payment_plans")
export class PaymentPlan {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Store, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "store_id" })
    store: Store;

    @Column({ type: "varchar", length: 150 })
    name: string;

    @Column({ type: "varchar", length: 150 })
    type: string; // e.g., "credit_card", "debit_card", "paypal", etc.

    @Column({ type: "boolean", default: false })
    requiresDownPayment: boolean;

    @Column({ type: "decimal", precision: 10, scale: 2, nullable: true, default: 0 })
    downPayment: number;

    @Column({ type: "decimal", precision: 10, scale: 2, nullable: true, default: 0 })
    maximumDiscount: number;

    @Column({ type: "decimal", precision: 10, scale: 2, nullable: true, default: 0 })
    minimumPurchase: number;

    @Column({ type: "integer", nullable: true, default: 0 })
    installmentInterval: number;

    @Column({ type: "boolean", default: false })
    generateInstallments: boolean;

    @Column({ type: "boolean", default: false })
    printsPaymentBooklet: boolean;

    @Column({ type: "integer", nullable: true, default: 0 })
    quantityInstallments: number;

    @Column({ type: "boolean", default: false })
    isDefault: boolean;

    @Column({ type: "boolean", default: true })
    isActive: boolean;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

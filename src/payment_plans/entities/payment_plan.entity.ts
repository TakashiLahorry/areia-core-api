import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("payment_plans")
@Index("UQ_payment_plans_store_replicated_from", ["store", "replicatedFromId", "replicatedFromStoreId"], {
    unique: true,
    where: `"replicated_from_id" IS NOT NULL AND "replicated_from_store_id" IS NOT NULL`,
})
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

    @Column({ name: "replicated_from_id", type: "uuid", nullable: true })
    replicatedFromId: string | null;

    @Column({ name: "replicated_from_store_id", type: "uuid", nullable: true })
    replicatedFromStoreId: string | null;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

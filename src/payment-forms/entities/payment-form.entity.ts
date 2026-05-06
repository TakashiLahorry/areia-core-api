import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("payment_forms")
export class PaymentForm {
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
    generateInstallments: boolean;

    @Column({ type: "integer", nullable: true, default: 0 })
    quantityInstallments: number;

    @Column({ type: "boolean", default: false })
    showInCheckout: boolean;

    @Column({ type: "boolean", default: true })
    isActive: boolean;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

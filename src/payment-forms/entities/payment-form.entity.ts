import { Store } from "@/stores/entities/store.entity";
import { PaymentFormType } from "@/types/enums/payment-form";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("payment_forms")
export class PaymentForm {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Store, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "store_id" })
    store: Store;

    @Column({ type: "enum", enum: PaymentFormType })
    type: PaymentFormType;

    @Column({ type: "varchar", length: 150 })
    name: string;

    @Column({ type: "boolean", default: false })
    showInCheckout: boolean;

    @Column({ type: "boolean", default: true })
    isActive: boolean;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

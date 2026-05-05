import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("customers")
export class Customer {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Store, { nullable: true, cascade: true, onDelete: "SET NULL" })
    store: Store;

    @Column({ type: "varchar", length: 150 })
    name: string;

    @Column({ type: "varchar", length: 150, nullable: true })
    email: string;

    @Column({ type: "varchar", length: 20, unique: true })
    phone: string;

    @Column({ type: "boolean", default: false })
    phoneIsWhatsapp: boolean;

    @Column({ type: "varchar", length: 150, nullable: true })
    whatsapp: string;

    @Column({ type: "varchar", length: 20, nullable: true })
    zipCode: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    address: string;

    @Column({ type: "varchar", length: 150, nullable: true })
    neighborhood: string;

    @Column({ type: "varchar", length: 150, nullable: true })
    city: string;

    @Column({ type: "varchar", length: 2, nullable: true })
    state: string;

    @Column({ type: "boolean", default: true })
    isActive: boolean;

    @Column({ type: "enum", enum: ["in_days", "in_debit"], default: "in_days" })
    status: "in_days" | "in_debit";

    @Column({ type: "boolean", default: false })
    isDefault: boolean;

    @Column({ type: "boolean", default: false })
    isSystem: boolean;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

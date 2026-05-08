import { Store } from "@/stores/entities/store.entity";
import { Tenant } from "@/tenants/entities/tenant.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("users")
export class User {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Tenant, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "tenant_id" })
    tenant: Tenant;

    @Column({ type: "varchar", length: 150 })
    name: string;

    @Column({ type: "varchar", length: 100, unique: true })
    accessCode: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    email: string;

    @Column({ type: "varchar", length: 255, select: false })
    password: string;

    @Column({ type: "boolean", default: true })
    active: boolean;

    @Column({ type: "boolean", default: false })
    changedPassword: boolean;

    @Column({ type: "varchar", length: 255, nullable: true, select: false })
    passwordResetCode: string | null;

    @Column({ type: "timestamp", nullable: true, select: false })
    passwordResetExpiresAt: Date | null;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}
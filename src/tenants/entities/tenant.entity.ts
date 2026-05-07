import { License } from "@/license/entities/license.entity";
import { Column, Entity, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("tenants")
export class Tenant {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ type: "varchar", length: 150 })
    name: string;

    @Column({ type: "varchar", length: 18, unique: true })
    document: string;

    @Column({ type: "varchar", length: 150 })
    segment: string;

    @Column({ type: "varchar", length: 150, unique: true })
    email: string;

    @Column({ type: "varchar", length: 20, nullable: true })
    phone: string;

    @Column({ type: "boolean", default: false })
    active: boolean;


    @OneToOne(() => License, (license) => license.tenant, {
        nullable: true,
    })
    license: License;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}
import { Tenant } from "@/tenants/entities/tenant.entity";
import { LicenseType } from "@/types/enums/license";
import type { LicenseFeatures } from "@/types/interfaces/license";
import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("license")
export class License {
    @PrimaryGeneratedColumn()
    id: string;

    @OneToOne(() => Tenant, (tenant) => tenant.license)
    @JoinColumn({ name: "tenant_id" })
    tenant: Tenant;

    @Column({ type: "enum", enum: LicenseType, default: LicenseType.TRIAL })
    licenseType: LicenseType;

    @Column({ type: "boolean", default: false })
    activationUsed: boolean;

    @Column({ type: "jsonb" })
    features: LicenseFeatures;

    @Column({ type: "timestamp with time zone" })
    startDate: Date;

    @Column({ type: "timestamp with time zone" })
    expirationDate: Date;

    @Column({ type: "int", default: 0 })
    extraDays: number;

    @Column({ type: "timestamp with time zone", nullable: true })
    activatedAt: Date | null;

    @Column({ type: "boolean", default: false })
    active: boolean;
}

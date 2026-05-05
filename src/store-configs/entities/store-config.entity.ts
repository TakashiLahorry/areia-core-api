import { Store } from "@/stores/entities/store.entity";
import { ThemePaletteName } from "@/types/enums/theme-palette.enum";
import type { ThemeColors } from "@/types/interfaces/theme-colors";
import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("store_config")
export class StoreConfig {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @OneToOne(() => Store, (store) => store.config, { onDelete: "CASCADE" })
    @JoinColumn({ name: "store_id" })
    store: Store;

    @Column({ type: "varchar", length: 255, nullable: true })
    licenseKey: string;

    @Column({ type: "boolean", default: false })
    licenseValid: boolean;

    @Column({ type: "timestamp with time zone", nullable: true })
    licenceExpiryDate: Date;

    @Column({ type: "integer", default: 0 })
    remainingLicenseDays: number;

    @Column({ type: "boolean", default: false })
    preferStoreDefaultCustomer: boolean;

    @Column({ type: "boolean", default: true })
    onlyStoreCustomers: boolean;

    @Column({ type: "varchar", length: 100, nullable: true })
    evolutionInstanceName: string;

    @Column({ type: "varchar", length: 150, nullable: true })
    evolutionInstanceId: string;

    @Column({ type: "varchar", length: 100, nullable: true })
    evolutionInstanceStatus: string;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    interest: number;

    @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
    fine: number;

    @Column({ type: 'enum', enum: ThemePaletteName, default: 'light' })
    themePalette: ThemePaletteName;

    @Column({ type: 'jsonb', nullable: true })
    themeColors: ThemeColors;
}

import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("store_config")
export class StoreConfig {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Store, (store) => store.configs, { cascade: true, onDelete: "CASCADE" })
    store: Store;

    @Column({ type: "boolean", default: false })
    preferStoreDefaultCustomer: boolean;

    @Column({ type: "boolean", default: true })
    onlyStoreCustomers: boolean;

    @Column({ type: "varchar", length: 255, nullable: true })
    licenseKey: string;

    @Column({ type: "boolean", default: false })
    licenseValid: boolean;

    @Column({ type: "timestamp with time zone", nullable: true })
    licenceExpiryDate: Date;

    @Column({ type: "integer", default: 0 })
    remainingLicenseDays: number;
}

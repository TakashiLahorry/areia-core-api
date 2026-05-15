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
    pixKey: string;

    @Column({ type: "boolean", default: false })
    preferStoreDefaultCustomer: boolean;

    @Column({ type: "boolean", default: true })
    onlyStoreCustomers: boolean;

    @Column({ name: "offers_delivery", type: "boolean", default: false })
    offersDelivery: boolean;

    @Column({ name: "storefront_new_order_sound", type: "boolean", default: true })
    storefrontNewOrderSound: boolean;

    @Column({ type: "enum", enum: ["a4", "reduced"], default: "a4" })
    templateOrderModel: "a4" | "reduced"; // modelo de pedido

    @Column({ type: "enum", enum: ["a4", "reduced"], default: "a4" })
    templateReceiptModel: "a4" | "reduced"; // modelo de recibo de pagamento (serve para pagamentos direto e parcelas)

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

    @Column({ type: "text", nullable: true })
    mpAccessToken: string;

    @Column({ type: "text", nullable: true })
    mpPublicKey: string;
}

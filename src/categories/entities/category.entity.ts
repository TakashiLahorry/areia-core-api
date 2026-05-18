import { Store } from "@/stores/entities/store.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("categories")
@Index("UQ_categories_store_replicated_from", ["store", "replicatedFromId", "replicatedFromStoreId"], {
    unique: true,
    where: `"replicated_from_id" IS NOT NULL AND "replicated_from_store_id" IS NOT NULL`,
})
export class Category {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Store, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "store_id" })
    store: Store;

    @Column({ type: "varchar", length: 150 })
    name: string;

    @Column({ type: "boolean", default: false })
    isPromo: boolean;

    @Column({ type: "float", default: 0 })
    promoDiscount: number;

    @Column({ name: "replicated_from_id", type: "uuid", nullable: true })
    replicatedFromId: string | null;

    @Column({ name: "replicated_from_store_id", type: "uuid", nullable: true })
    replicatedFromStoreId: string | null;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}

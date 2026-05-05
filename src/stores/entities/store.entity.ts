import { Category } from "@/categories/entities/category.entity";
import { PaymentForm } from "@/payment-forms/entities/payment-form.entity";
import { Product } from "@/products/entities/product.entity";
import { StoreConfig } from "@/store-configs/entities/store-config.entity";
import { Tenant } from "@/tenants/entities/tenant.entity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("stores")
export class Store {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Tenant, { cascade: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "tenant_id" })
    tenant: Tenant;

    @Column({ type: "boolean", default: false })
    active: boolean;

    @Column({ type: "varchar", length: 100, nullable: true, unique: true })
    subdomain: string;

    @Column({ type: "varchar", length: 150 })
    name: string;

    @Column({ type: "varchar", length: 150, unique: true })
    slug: string;

    @Column({ type: "varchar", length: 20, nullable: true })
    whatsAppNumber: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    instagramLink: string;

    @Column({ type: "varchar", length: 255, nullable: true, unique: true })
    email: string;

    @Column({ type: "varchar", length: 20, nullable: true })
    cellphone: string;

    @Column({ type: "boolean", default: false })
    open: boolean;

    @Column({ type: "varchar", length: 150, nullable: true })
    openingHours: string;

    @Column({ type: "decimal", precision: 9, scale: 2, default: 0 })
    deliveryFee: number;

    @Column({ type: "decimal", precision: 9, scale: 2, default: 0 })
    minimumOrderAmount: number;

    @Column({ type: "varchar", length: 255, nullable: true })
    description: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    logoUrl: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    coverImageUrl: string;

    @Column({ type: "varchar", length: 20, nullable: true })
    zipCode: string;

    @Column({ type: "varchar", length: 255, nullable: true })
    address: string;

    @Column({ type: "varchar", length: 100, nullable: true })
    city: string;

    @Column({ type: "varchar", length: 2, nullable: true })
    state: string;

    @OneToOne(() => StoreConfig, (config) => config.store)
    config: StoreConfig;

    @OneToMany(() => Category, (category) => category.store)
    categories: Category[];

    @OneToMany(() => Product, (product) => product.store)
    products: Product[];

    @OneToMany(() => PaymentForm, (paymentForm) => paymentForm.store)
    paymentForms: PaymentForm[];

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    createdAt: Date;

    @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
    updatedAt: Date;
}
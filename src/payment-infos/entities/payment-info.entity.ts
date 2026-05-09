import { PaymentForm } from "@/payment-forms/entities/payment-form.entity";
import { Payment } from "@/payments/entities/payment.entity";
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity("payment_infos")
export class PaymentInfo {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Payment, (payment) => payment.paymentInfos, { onDelete: "CASCADE" })
    payment: Payment;

    @ManyToOne(() => PaymentForm, { onDelete: "CASCADE" })
    paymentForm: PaymentForm;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    amount: number;
}

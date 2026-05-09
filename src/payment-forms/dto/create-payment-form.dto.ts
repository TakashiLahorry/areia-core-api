import { PaymentFormType } from "@/types/enums/payment-form";
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString } from "class-validator";

export class CreatePaymentFormDto {
    @IsString()
    name: string;

    @IsEnum(PaymentFormType)
    type: PaymentFormType;

    @IsOptional()
    @IsBoolean()
    showInCheckout?: boolean;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
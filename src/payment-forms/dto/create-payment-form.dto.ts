import { IsBoolean, IsOptional, IsString } from "class-validator";

export class CreatePaymentFormDto {
    @IsString()
    name: string;

    @IsString()
    type: string; // e.g., "credit_card", "debit_card", "paypal", etc.

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
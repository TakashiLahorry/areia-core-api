import { IsBoolean, IsNumber, IsOptional, IsString } from "class-validator";

export class CreatePaymentFormDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsBoolean()
    showInCheckout?: boolean;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
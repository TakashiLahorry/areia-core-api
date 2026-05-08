import { IsBoolean, IsNumber, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class CreatePaymentPlanDto {
    @IsString()
    @MaxLength(150)
    name: string;

    @IsString()
    @MaxLength(150)
    type: string;

    @IsOptional()
    @IsBoolean()
    requiresDownPayment?: boolean;

    @IsOptional()
    @IsNumber()
    @Min(0)
    downPayment?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    maximumDiscount?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    minimumPurchase?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    installmentInterval?: number;

    @IsOptional()
    @IsBoolean()
    generateInstallments?: boolean;

    @IsOptional()
    @IsBoolean()
    printsPaymentBooklet?: boolean;

    @IsOptional()
    @IsNumber()
    @Min(0)
    quantityInstallments?: number;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;
}

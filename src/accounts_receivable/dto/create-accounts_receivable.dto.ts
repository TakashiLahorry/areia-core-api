import { IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateAccountsReceivableDto {
    @IsString()
    store: string;

    @IsString()
    order: string;

    @IsString()
    customer: string;

    @IsOptional()
    @IsNumber()
    @Min(1)
    installments?: number;

    @IsNumber()
    @Min(0)
    amount: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    discount?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    downPaymentAmount?: number;

    @IsNumber()
    @Min(0)
    totalAmount: number;
}

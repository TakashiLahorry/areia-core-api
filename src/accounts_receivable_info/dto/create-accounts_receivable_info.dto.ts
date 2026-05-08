import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateAccountsReceivableInfoDto {
    @IsString()
    accountsReceivable: string;

    @IsNumber()
    @Min(1)
    installment: number;

    @IsDateString()
    dueDate: string;

    @IsNumber()
    @Min(0)
    amount: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    penaltyFee?: number;

    @IsOptional()
    @IsNumber()
    @Min(0)
    interestFee?: number;

    @IsNumber()
    @Min(0)
    totalAmount: number;

    @IsOptional()
    @IsEnum(["pending", "paid", "overdue"])
    status?: "pending" | "paid" | "overdue";

    @IsOptional()
    @IsDateString()
    paymentDate?: string;
}

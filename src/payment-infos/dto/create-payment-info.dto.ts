import { IsNumber, IsOptional, IsString } from "class-validator";

export class CreatePaymentInfoDto {
    @IsOptional()
    @IsString()
    payment?: string;

    @IsString()
    paymentForm: string;

    @IsNumber()
    amount: number;
}
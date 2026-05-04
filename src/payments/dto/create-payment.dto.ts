import { CreatePaymentInfoDto } from "@/payment-infos/dto/create-payment-info.dto";
import { Type } from "class-transformer";
import { IsArray, IsEnum, IsNumber, IsOptional, ValidateNested } from "class-validator";

export class CreatePaymentDto {
    @IsNumber()
    totalPayable: number;

    @IsOptional()
    @IsEnum(["percentage", "fixed"])
    discountType: "percentage" | "fixed";

    @IsOptional()
    @IsNumber()
    discount?: number;

    @IsNumber()
    totalPaid: number;

    @IsOptional()
    @IsNumber()
    change?: number;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreatePaymentInfoDto)
    paymentInfos: CreatePaymentInfoDto[];
}

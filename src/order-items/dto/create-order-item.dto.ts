import { IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateOrderItemDto {
    @IsString()
    product: string;

    @IsOptional()
    @IsString()
    variant?: string;

    @IsNumber()
    @Min(1)
    quantity: number;
}

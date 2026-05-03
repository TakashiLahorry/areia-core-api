import { OrderChannel, OrderStatus } from "@/types/enums/order.enum";
import { CreateOrderItemDto } from "@/order-items/dto/create-order-item.dto";
import { Type } from "class-transformer";
import { IsArray, IsEnum, IsNumber, IsOptional, IsString, Min, ValidateNested } from "class-validator";

export class CreateOrderDto {
    @IsString()
    customer: string;

    @IsOptional()
    @IsEnum(OrderStatus)
    status?: OrderStatus;

    @IsEnum(OrderChannel)
    channel: OrderChannel;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateOrderItemDto)
    items: CreateOrderItemDto[];

    @IsOptional()
    @IsEnum(["percentage", "fixed"])
    discountType: "percentage" | "fixed";

    @IsOptional()
    @IsNumber()
    @Min(0)
    discount?: number;
}

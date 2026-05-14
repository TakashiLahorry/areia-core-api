import { OrderChannel, OrderFulfillment, OrderStatus } from "@/types/enums/order.enum";
import { CreateOrderItemDto } from "@/order-items/dto/create-order-item.dto";
import { Type } from "class-transformer";
import { IsArray, IsEnum, IsNumber, IsOptional, IsString, Min, ValidateNested } from "class-validator";
import { CreateCustomerDto } from "@/customers/dto/create-customer.dto";

export class CreateOrderDto {
    @IsOptional()
    @IsString()
    customer?: string;

    @IsOptional()
    @IsString()
    paymentPlan?: string;

    @IsOptional()
    @ValidateNested()
    @Type(() => CreateCustomerDto)
    customerPayload?: CreateCustomerDto;

    @IsOptional()
    @IsEnum(OrderStatus)
    status?: OrderStatus;

    @IsEnum(OrderChannel)
    channel: OrderChannel;

    @IsOptional()
    @IsEnum(OrderFulfillment)
    fulfillment?: OrderFulfillment;

    @IsOptional()
    @IsNumber()
    @Min(0)
    deliveryFee?: number;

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

    @IsOptional()
    @IsString()
    onlinePaymentLabel?: string;
}

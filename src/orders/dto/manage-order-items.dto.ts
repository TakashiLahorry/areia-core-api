import { Type } from "class-transformer";
import { IsArray, IsNumber, IsOptional, IsString, Min, ValidateNested } from "class-validator";

class AddOrderItemInputDto {
    @IsString()
    product: string;

    @IsOptional()
    @IsString()
    variant?: string;

    @IsNumber()
    @Min(1)
    quantity: number;
}

class UpdateOrderItemInputDto {
    @IsString()
    id: string;

    @IsOptional()
    @IsString()
    product?: string;

    @IsOptional()
    @IsString()
    variant?: string;

    @IsOptional()
    @IsNumber()
    @Min(1)
    quantity?: number;
}

export class ManageOrderItemsDto {
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => AddOrderItemInputDto)
    add?: AddOrderItemInputDto[];

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => UpdateOrderItemInputDto)
    update?: UpdateOrderItemInputDto[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    remove?: string[];
}

import { IsNumber, IsOptional, IsString } from "class-validator";

export class CreateProductVariantDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    barCode?: string;

    @IsOptional()
    @IsNumber()
    price?: number;

    @IsOptional()
    @IsNumber()
    stock?: number;

    @IsOptional()
    @IsString()
    imageUrl?: string;
}

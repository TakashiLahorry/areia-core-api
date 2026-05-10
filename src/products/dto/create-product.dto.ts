import { IsArray, IsBoolean, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateProductDto {
    @IsString()
    category: string;

    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsString()
    barCode?: string;

    @IsOptional()
    @IsString()
    ean?: string;

    @IsOptional()
    @IsString()
    supplierTaxId?: string;

    @IsOptional()
    @IsString()
    supplierProductCode?: string;

    @IsOptional()
    @IsString()
    ncm?: string;

    @IsOptional()
    @IsString()
    commercialUnit?: string;

    @IsNumber()
    price: number;

    @IsOptional()
    @IsNumber()
    stock?: number;

    @IsOptional()
    @IsNumber()
    minimumStock?: number;

    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @IsOptional()
    @IsBoolean()
    showPriceInCatalog?: boolean;

    @IsOptional()
    @IsBoolean()
    validateStock?: boolean;

    @IsOptional()
    @IsString()
    imageUrl?: string;

    @IsOptional()
    @IsString()
    imagePublicId?: string;

    @IsOptional()
    @IsArray({ each: true })
    images?: string[];
}

import { IsBoolean, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateCategoryDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsBoolean()
    isPromo?: boolean;

    @IsOptional()
    @IsNumber()
    promoDiscount?: number;
}

import { IsBoolean, IsOptional, IsNumber, Min } from "class-validator";

export class LicenseFeatureDto {
    @IsOptional()
    @IsBoolean()
    financial?: boolean;

    @IsOptional()
    @IsBoolean()
    whatsapp?: boolean;

    @IsOptional()
    @IsBoolean()
    mercadopago?: boolean;

    @IsOptional()
    @IsBoolean()
    multiStore?: boolean;

    @IsOptional()
    @IsNumber()
    @Min(1)
    maxStores?: number;
}
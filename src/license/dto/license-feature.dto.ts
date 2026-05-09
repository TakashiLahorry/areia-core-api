import { IsBoolean, IsOptional } from "class-validator";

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
}
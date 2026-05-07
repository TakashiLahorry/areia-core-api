import { LicenseType } from "@/types/enums/license";
import { IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, Min, ValidateNested } from "class-validator";
import { LicenseFeatureDto } from "./license-feature.dto";
import { Type } from "class-transformer";

export class CreateLicenseDto {
    @IsOptional()
    @IsEnum(LicenseType)
    licenseType: LicenseType;

    @IsBoolean()
    activationUsed: boolean;

    @ValidateNested()
    @Type(() => LicenseFeatureDto)
    features: LicenseFeatureDto;

    @IsDateString()
    startDate: Date;

    @IsDateString()
    expirationDate: Date;

    @IsOptional()
    @IsInt()
    @Min(0)
    extraDays: number;

    @IsOptional()
    @IsDateString()
    activatedAt: Date | null;

    @IsBoolean()
    active: boolean;
}

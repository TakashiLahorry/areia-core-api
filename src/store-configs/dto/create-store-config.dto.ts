import { ThemePaletteName } from "@/types/enums/theme-palette.enum";
import type { ThemeColors } from "@/types/interfaces/theme-colors";
import { Type } from "class-transformer";
import { IsBoolean, IsEnum, IsOptional, IsString, ValidateNested } from "class-validator";

export class CreateStoreConfigDto {
    @IsOptional()
    @IsString()
    licenseKey: string;

    @IsOptional()
    @IsBoolean()
    preferStoreDefaultCustomer: boolean;

    @IsOptional()
    @IsBoolean()
    onlyStoreCustomers: boolean;

    @IsOptional()
    @IsEnum(ThemePaletteName)
    themePalette: ThemePaletteName;

    @IsOptional()
    @ValidateNested()
    @Type(() => Object)
    themeColors: ThemeColors;
}

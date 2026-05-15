import { ThemePaletteName } from "@/types/enums/theme-palette.enum";
import { Type } from "class-transformer";
import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";
import { ThemeColorsDto } from "./theme-color.dto";

export class CreateStoreConfigDto {
    @IsOptional()
    @IsString()
    pixKey?: string;

    @IsOptional()
    @IsBoolean()
    preferStoreDefaultCustomer: boolean;

    @IsOptional()
    @IsBoolean()
    onlyStoreCustomers: boolean;

    @IsOptional()
    @IsBoolean()
    offersDelivery?: boolean;

    @IsOptional()
    @IsBoolean()
    storefrontNewOrderSound?: boolean;

    @IsOptional()
    @IsEnum(["a4", "reduced"])
    templateOrderModel?: "a4" | "reduced";

    @IsOptional()
    @IsEnum(["a4", "reduced"])
    templateReceiptModel?: "a4" | "reduced";

    @IsOptional()
    @IsEnum(ThemePaletteName)
    themePalette: ThemePaletteName;

    @IsOptional()
    @ValidateNested()
    @Type(() => ThemeColorsDto)
    themeColors: ThemeColorsDto;

    @IsOptional()
    @IsString()
    evolutionInstanceName?: string;

    @IsOptional()
    @IsString()
    evolutionInstanceId?: string;

    @IsOptional()
    @IsString()
    evolutionInstanceStatus?: string;

    @IsOptional()
    @IsNumber()
    interest?: number;

    @IsOptional()
    @IsNumber()
    fine?: number;

    @IsOptional()
    @IsString()
    mpAccessToken?: string;

    @IsOptional()
    @IsString()
    mpPublicKey?: string;
}

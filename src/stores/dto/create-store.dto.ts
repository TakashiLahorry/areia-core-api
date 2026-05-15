import {
    IsBoolean,
    IsEmail,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
    Length,
    MaxLength
} from "class-validator";

export class CreateStoreDto {
    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    subdomain?: string;

    @IsString()
    @MaxLength(150)
    name: string;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    slug?: string;

    @IsOptional()
    @IsString()
    @Length(10, 20)
    whatsAppNumber?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    instagramLink?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    @Length(10, 20)
    cellphone?: string;

    @IsOptional()
    @IsBoolean()
    open?: boolean;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    openingHours?: string;

    @IsOptional()
    @IsNumber()
    deliveryFee?: number;

    @IsOptional()
    @IsNumber()
    minimumOrderAmount?: number;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    description?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    logoUrl?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    coverImageUrl?: string;

    @IsOptional()
    @IsString()
    @Length(8, 20)
    zipCode?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    address?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    city?: string;

    @IsOptional()
    @IsString()
    @Length(2, 2)
    state?: string;
}
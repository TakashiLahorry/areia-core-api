import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateCustomerDto {
    @IsString()
    @IsNotEmpty({ message: "Name is mandatory." })
    name: string;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    email?: string;

    @IsString()
    @MaxLength(20)
    @IsNotEmpty({ message: "A cell phone is mandatory." })
    phone: string;

    @IsOptional()
    @IsBoolean()
    phoneIsWhatsapp?: boolean;

    @IsOptional()
    @IsString()
    @MaxLength(20)
    whatsapp?: string;

    @IsOptional()
    @IsString()
    zipCode?: string;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    address?: string;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    neighborhood?: string;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    city?: string;

    @IsOptional()
    @IsString()
    @MaxLength(2)
    state?: string;

    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}

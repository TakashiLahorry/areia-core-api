import {
    IsBoolean,
    IsEmail,
    IsOptional,
    IsString,
    Length,
    Matches,
} from "class-validator";

export class CreateTenantDto {
    @IsString()
    @Length(1, 150)
    name: string;

    @IsString()
    @Length(11, 18)
    @Matches(/^[0-9.\-\/]+$/, {
        message: "document must be a valid CPF or CNPJ format",
    })
    document: string;

    @IsString()
    @Length(1, 150)
    segment: string;

    @IsEmail()
    email: string;

    @IsOptional()
    @IsString()
    @Length(8, 20)
    phone?: string;

    @IsOptional()
    @IsBoolean()
    active?: boolean;
}
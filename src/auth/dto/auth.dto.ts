import { IsBoolean, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';

export class AuthDto {
    @IsString()
    accessCode: string;

    @IsString()
    password: string;

    @IsOptional()
    @IsBoolean()
    forceSession?: boolean;
}

export class ChangePasswordDto {
    @IsString()
    @IsNotEmpty()
    oldPassword: string;

    @IsString()
    @Length(6, 64)
    newPassword: string;
}

export class RequestPasswordResetDto {
    @IsString()
    @IsNotEmpty()
    accessCode: string;
}

export class ConfirmPasswordResetDto {
    @IsString()
    @IsNotEmpty()
    accessCode: string;

    @IsString()
    @IsNotEmpty()
    recoveryCode: string;

    @IsString()
    @Length(6, 64)
    newPassword: string;
}
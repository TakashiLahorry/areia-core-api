import { IsNotEmpty, IsString, Length } from 'class-validator';

export class AuthDto {
    @IsString()
    accessCode: string;

    @IsString()
    password: string;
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
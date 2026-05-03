import { IsEmail, IsString } from 'class-validator';

export class AuthDto {
    @IsString()
    accessCode: string;

    @IsString()
    password: string;
}
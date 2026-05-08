import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthJwtGuard } from './auth.jwt.guard';
import { AuthDto, ChangePasswordDto, ConfirmPasswordResetDto, RequestPasswordResetDto } from './dto/auth.dto';

@Controller()
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Post('auth')
    async authenticate(@Body() authDto: AuthDto) {
        return this.authService.authenticateUser(authDto.accessCode, authDto.password);
    }

    @UseGuards(AuthJwtGuard)
    @Get('auth/me')
    authMe(@Req() req) {
        return {
            valid: true,
            user: req.user,
        };
    }

    @UseGuards(AuthJwtGuard)
    @Post('auth/change-password')
    async changePassword(@Req() req, @Body() changePasswordDto: ChangePasswordDto) {
        return this.authService.changePassword(
            req.user.id,
            changePasswordDto.oldPassword,
            changePasswordDto.newPassword,
        );
    }

    @Post('auth/password-reset/request')
    async requestPasswordReset(@Body() requestPasswordResetDto: RequestPasswordResetDto) {
        return this.authService.requestPasswordReset(requestPasswordResetDto.accessCode);
    }

    @Post('auth/password-reset/confirm')
    async confirmPasswordReset(@Body() confirmPasswordResetDto: ConfirmPasswordResetDto) {
        return this.authService.confirmPasswordReset(
            confirmPasswordResetDto.accessCode,
            confirmPasswordResetDto.recoveryCode,
            confirmPasswordResetDto.newPassword,
        );
    }
}
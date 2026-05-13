import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthDto, ChangePasswordDto, ConfirmPasswordResetDto, RequestPasswordResetDto } from './dto/auth.dto';
import { Public } from './decorators/public.decorator';

@Controller()
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Public()
    @Post('auth')
    async authenticate(@Body() authDto: AuthDto) {
        return this.authService.authenticateUser(
            authDto.accessCode,
            authDto.password,
            Boolean(authDto.forceSession),
        );
    }

    @Get('auth/me')
    authMe(@Req() req) {
        return {
            valid: true,
            user: req.user,
        };
    }

    @Post('auth/change-password')
    async changePassword(@Req() req, @Body() changePasswordDto: ChangePasswordDto) {
        return this.authService.changePassword(
            req.user.id,
            changePasswordDto.oldPassword,
            changePasswordDto.newPassword,
        );
    }

    @Public()
    @Post('auth/password-reset/request')
    async requestPasswordReset(@Body() requestPasswordResetDto: RequestPasswordResetDto) {
        return this.authService.requestPasswordReset(requestPasswordResetDto.accessCode);
    }

    @Public()
    @Post('auth/password-reset/confirm')
    async confirmPasswordReset(@Body() confirmPasswordResetDto: ConfirmPasswordResetDto) {
        return this.authService.confirmPasswordReset(
            confirmPasswordResetDto.accessCode,
            confirmPasswordResetDto.recoveryCode,
            confirmPasswordResetDto.newPassword,
        );
    }
}

import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthJwtGuard } from './auth.jwt.guard';
import { AuthDto } from './dto/auth.dto';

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
}
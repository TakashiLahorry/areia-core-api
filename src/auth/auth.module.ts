/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from 'src/users/users.module';
import { authConstants } from './auth.constants';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/users/entities/user.entity';
import { AuthJwtStrategy } from './auth.jwt.strategy';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { EmailModule } from '@/common/email/email.module';

@Module({
    imports: [
        UsersModule,
        PassportModule,
        JwtModule.register({
            global: true,
            secret: authConstants.secret,
            signOptions: { expiresIn: '1h' },
        }),
        TypeOrmModule.forFeature([User]),
        EmailModule,
    ],
    providers: [AuthService, AuthJwtStrategy],
    controllers: [AuthController],
})
export class AuthModule { }
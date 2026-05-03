import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { authConstants } from './auth.constants';
import { Injectable } from '@nestjs/common';
import { User } from 'src/users/entities/user.entity';

@Injectable()
export class AuthJwtStrategy extends PassportStrategy(Strategy) {
    constructor() {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: authConstants.secret,
        });
    }

    async validate(payload: {
        sub: string;
        id: string;
        name: string;
        accessCode: string;
        email: string;
        tenant: string;
        active: boolean;
        changedPassword: boolean;
    }) {
        return {
            id: payload.id ?? payload.sub,
            name: payload.name,
            accessCode: payload.accessCode,
            email: payload.email,
            tenant: payload.tenant,
            active: payload.active,
            changedPassword: payload.changedPassword,
        };
    }
}
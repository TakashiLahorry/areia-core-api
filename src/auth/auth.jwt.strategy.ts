import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { authConstants } from './auth.constants';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/users/entities/user.entity';
import { UserRole } from '@/types/enums/user-role.enum';
import {
    sanitizePanelPermissions,
    type PanelPermissions,
} from '@/types/interfaces/panel-permissions';

@Injectable()
export class AuthJwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: authConstants.secret,
        });
    }

    async validate(payload: {
        sub: string;
        id?: string;
        name: string;
        accessCode: string;
        email: string;
        tenant: string;
        active: boolean;
        changedPassword: boolean;
        role?: UserRole;
        storeId?: string | null;
        panelPermissions?: PanelPermissions | null;
        sid?: string;
    }) {
        const userId = payload.id ?? payload.sub;
        const dbUser = await this.userRepository.findOne({
            where: { id: userId },
            select: ['id', 'active', 'authSessionId'],
        });
        if (!dbUser?.active) {
            throw new UnauthorizedException();
        }
        if (dbUser.authSessionId) {
            if (!payload.sid || payload.sid !== dbUser.authSessionId) {
                throw new UnauthorizedException();
            }
        }

        const role = payload.role ?? UserRole.TENANT_ADMIN;
        return {
            id: payload.id ?? payload.sub,
            name: payload.name,
            accessCode: payload.accessCode,
            email: payload.email,
            tenant: payload.tenant,
            active: payload.active,
            changedPassword: payload.changedPassword,
            role,
            storeId: payload.storeId ?? null,
            panelPermissions: sanitizePanelPermissions(payload.panelPermissions),
        };
    }
}

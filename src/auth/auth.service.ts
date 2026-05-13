/* eslint-disable prettier/prettier */
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from 'src/users/entities/user.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { EmailService } from '@/common/email/email.service';
import { UserRole } from '@/types/enums/user-role.enum';
import { sanitizePanelPermissions } from '@/types/interfaces/panel-permissions';

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly jwtService: JwtService,
        private readonly emailService: EmailService,
    ) { }

    async authenticateUser(accessCode: string, password: string, forceSession = false) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.tenant', 'tenant')
            .leftJoinAndSelect('user.store', 'store')
            .addSelect('user.password')
            .where('user.accessCode = :accessCode', { accessCode })
            .getOne();
        if (!user) {
            throw new NotFoundException('User not found!');
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            throw new NotFoundException('Password incorrect!');
        }

        if (user.authSessionId && !forceSession) {
            throw new ConflictException('SESSION_ACTIVE_ELSEWHERE');
        }

        const sessionId = randomUUID();
        user.authSessionId = sessionId;
        await this.userRepository.save(user);

        const role = user.role ?? UserRole.TENANT_ADMIN;
        const storeId = user.store?.id ?? null;
        const panelPermissions = sanitizePanelPermissions(user.panelPermissions);

        const payload = {
            sub: user.id,
            id: user.id,
            name: user.name,
            accessCode: user.accessCode,
            email: user.email,
            tenant: user.tenant.id,
            active: user.active,
            changedPassword: user.changedPassword,
            role,
            storeId,
            panelPermissions,
            sid: sessionId,
        };

        return {
            access_token: this.jwtService.sign(payload),
            user: {
                id: user.id,
                name: user.name,
                accessCode: user.accessCode,
                email: user.email,
                tenant: user.tenant.id,
                active: user.active,
                changedPassword: user.changedPassword,
                role,
                storeId,
                panelPermissions,
            },
        };
    }

    async changePassword(userId: string, oldPassword: string, newPassword: string) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.password')
            .where('user.id = :userId', { userId })
            .getOne();

        if (!user) {
            throw new NotFoundException('User not found!');
        }

        const oldPasswordMatch = await bcrypt.compare(oldPassword, user.password);
        if (!oldPasswordMatch) {
            throw new BadRequestException('Old password is incorrect');
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.changedPassword = true;
        user.passwordResetCode = null;
        user.passwordResetExpiresAt = null;

        await this.userRepository.save(user);

        return { message: 'Password updated successfully' };
    }

    async requestPasswordReset(accessCode: string) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.passwordResetCode')
            .addSelect('user.passwordResetExpiresAt')
            .where('user.accessCode = :accessCode', { accessCode })
            .getOne();

        if (!user) {
            throw new NotFoundException('User not found!');
        }

        if (!user.email) {
            throw new BadRequestException('User email is not configured');
        }

        const recoveryCode = this.generateRecoveryCode();
        const expiresInMinutes = 15;

        user.passwordResetCode = await bcrypt.hash(recoveryCode, 10);
        user.passwordResetExpiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);
        await this.userRepository.save(user);

        await this.emailService.sendPasswordRecoveryEmail({
            to: user.email,
            name: user.name,
            accessCode: user.accessCode,
            recoveryCode,
            expiresInMinutes,
        });

        return {
            message: 'Password recovery code sent to email',
            accessCode: user.accessCode,
        };
    }

    async confirmPasswordReset(accessCode: string, recoveryCode: string, newPassword: string) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.passwordResetCode')
            .addSelect('user.passwordResetExpiresAt')
            .where('user.accessCode = :accessCode', { accessCode })
            .getOne();

        if (!user) {
            throw new NotFoundException('User not found!');
        }

        if (!user.passwordResetCode || !user.passwordResetExpiresAt) {
            throw new BadRequestException('No password recovery request found');
        }

        if (user.passwordResetExpiresAt.getTime() < Date.now()) {
            throw new BadRequestException('Password recovery code has expired');
        }

        const codeMatch = await bcrypt.compare(recoveryCode, user.passwordResetCode);
        if (!codeMatch) {
            throw new BadRequestException('Invalid recovery code');
        }

        user.password = await bcrypt.hash(newPassword, 10);
        user.changedPassword = true;
        user.passwordResetCode = null;
        user.passwordResetExpiresAt = null;

        await this.userRepository.save(user);

        return { message: 'Password reset successfully' };
    }

    private generateRecoveryCode() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
}
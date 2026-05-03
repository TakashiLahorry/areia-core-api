/* eslint-disable prettier/prettier */
import { Injectable, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from 'src/users/entities/user.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly jwtService: JwtService,
    ) { }

    async authenticateUser(accessCode: string, password: string) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .leftJoinAndSelect('user.tenant', 'tenant')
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

        const payload = {
            sub: user.id,
            id: user.id,
            name: user.name,
            accessCode: user.accessCode,
            email: user.email,
            tenant: user.tenant.id,
            active: user.active,
            changedPassword: user.changedPassword,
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
            },
        };
    }
}
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Brackets, Repository } from 'typeorm';
import { Tenant } from '@/tenants/entities/tenant.entity';
import { Store } from '@/stores/entities/store.entity';
import { generateUniqueAccessCode } from '@/util/base.util';
import * as bcrypt from 'bcrypt';
import { UserRole } from '@/types/enums/user-role.enum';
import {
  isTenantAdminRole,
  sanitizePanelPermissions,
} from '@/types/interfaces/panel-permissions';
import { EmailService } from '@/common/email/email.service';

export type AuthUserPayload = {
  id: string;
  name: string;
  accessCode: string;
  email: string;
  tenant: string;
  active: boolean;
  changedPassword: boolean;
  role: UserRole;
  storeId: string | null;
  panelPermissions: ReturnType<typeof sanitizePanelPermissions>;
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    private readonly emailService: EmailService,
  ) {}

  private async resolveStoreForUserAssignment(
    tenantId: string,
    contextStore: Store,
    storeId?: string,
  ): Promise<Store> {
    if (!storeId || storeId === contextStore.id) {
      return contextStore;
    }

    const picked = await this.storeRepository.findOne({
      where: { id: storeId },
      relations: ['tenant'],
    });
    if (!picked?.tenant || picked.tenant.id !== tenantId) {
      throw new BadRequestException('Loja inválida para esta conta');
    }
    return picked;
  }

  toAuthPayload(user: User): AuthUserPayload {
    return {
      id: user.id,
      name: user.name,
      accessCode: user.accessCode,
      email: user.email,
      tenant: user.tenant.id,
      active: user.active,
      changedPassword: user.changedPassword,
      role: user.role ?? UserRole.TENANT_ADMIN,
      storeId: user.store?.id ?? null,
      panelPermissions: sanitizePanelPermissions(user.panelPermissions),
    };
  }

  sanitizeUserResponse(user: User) {
    return {
      id: user.id,
      name: user.name,
      accessCode: user.accessCode,
      email: user.email,
      active: user.active,
      changedPassword: user.changedPassword,
      role: user.role ?? UserRole.TENANT_ADMIN,
      storeId: user.store?.id ?? null,
      panelPermissions: sanitizePanelPermissions(user.panelPermissions),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  assertCanManageStoreUsers(actor: AuthUserPayload, store: Store) {
    if (actor.tenant !== store.tenant.id) {
      throw new ForbiddenException('You cannot manage users for this store');
    }
    if (isTenantAdminRole(actor.role)) {
      return;
    }
    if (actor.role === UserRole.STORE_USER) {
      if (actor.storeId !== store.id) {
        throw new ForbiddenException('You cannot manage users for this store');
      }
      const can =
        actor.panelPermissions?.settings?.edit === true ||
        actor.panelPermissions?.settings?.create === true;
      if (!can) {
        throw new ForbiddenException('Insufficient permission to manage users');
      }
      return;
    }
    throw new ForbiddenException('Insufficient permission to manage users');
  }

  async findForStoreContext(tenantId: string, storeId: string) {
    return this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.store', 'store')
      .leftJoinAndSelect('user.tenant', 'tenant')
      .where('tenant.id = :tenantId', { tenantId })
      .andWhere(
        new Brackets((qb) => {
          qb.where('store.id = :storeId', { storeId }).orWhere(
            new Brackets((qb2) => {
              qb2
                .where('user.role = :admin', { admin: UserRole.TENANT_ADMIN })
                .andWhere('user.store_id IS NULL');
            }),
          );
        }),
      )
      .orderBy('user.createdAt', 'ASC')
      .getMany();
  }

  async createForStore(
    storeId: string,
    actor: AuthUserPayload,
    dto: CreateUserDto,
  ) {
    const store = await this.storeRepository.findOne({
      where: { id: storeId },
      relations: ['tenant'],
    });
    if (!store?.tenant) {
      throw new NotFoundException('Store not found');
    }

    this.assertCanManageStoreUsers(actor, store);

    const role = dto.role ?? UserRole.STORE_USER;

    if (role === UserRole.TENANT_ADMIN && !isTenantAdminRole(actor.role)) {
      throw new ForbiddenException('Only tenant admins can create tenant admin users');
    }

    if (role === UserRole.STORE_USER) {
      if (dto.panelPermissions && !isTenantAdminRole(actor.role)) {
        throw new ForbiddenException('Only tenant admins can assign granular permissions');
      }
    }

    const email = dto.email?.trim().toLowerCase();
    if (!email) {
      throw new BadRequestException('Email is required to invite a user');
    }

    const existing = await this.userRepository.findOne({
      where: { tenant: { id: store.tenant.id }, email },
    });
    if (existing) {
      throw new ConflictException('A user with this email already exists for this account');
    }

    let plainPassword = dto.password?.trim();
    if (!plainPassword || plainPassword.length < 6) {
      plainPassword =
        Math.random().toString(36).slice(-8) +
        Math.random().toString(36).slice(-4).toUpperCase() +
        '!1';
    }

    const accessCode = await generateUniqueAccessCode(this.userRepository);
    const panelPermissions = sanitizePanelPermissions(dto.panelPermissions);

    const targetStore =
      role === UserRole.TENANT_ADMIN
        ? null
        : await this.resolveStoreForUserAssignment(
            store.tenant.id,
            store,
            isTenantAdminRole(actor.role) ? dto.storeId : store.id,
          );

    const user = this.userRepository.create({
      name: dto.name.trim(),
      email,
      password: await bcrypt.hash(plainPassword, 10),
      tenant: store.tenant,
      store: targetStore,
      role,
      panelPermissions: isTenantAdminRole(role) ? null : panelPermissions,
      active: dto.active ?? true,
      changedPassword: dto.changedPassword ?? false,
      accessCode,
    });

    const saved = await this.userRepository.save(user);

    try {
      await this.emailService.sendStoreUserInviteEmail({
        to: email,
        name: saved.name,
        accessCode: saved.accessCode,
        temporaryPassword: plainPassword,
        storeName: store.name,
      });
    } catch (e) {
      console.error('Failed to send invite email', e);
    }

    const full = await this.userRepository.findOne({
      where: { id: saved.id },
      relations: ['store', 'tenant'],
    });
    if (!full) {
      throw new NotFoundException('User not found after create');
    }

    return this.sanitizeUserResponse(full);
  }

  async updateStoreUser(
    storeId: string,
    userId: string,
    actor: AuthUserPayload,
    dto: UpdateUserDto,
  ) {
    const store = await this.storeRepository.findOne({
      where: { id: storeId },
      relations: ['tenant'],
    });
    if (!store?.tenant) {
      throw new NotFoundException('Store not found');
    }

    this.assertCanManageStoreUsers(actor, store);

    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['store', 'tenant'],
    });
    if (!user || user.tenant.id !== store.tenant.id) {
      throw new NotFoundException('User not found');
    }

    if (user.id === actor.id) {
      if (dto.role != null && dto.role !== user.role) {
        throw new BadRequestException('You cannot change your own role');
      }
    }

    if (dto.role === UserRole.TENANT_ADMIN && !isTenantAdminRole(actor.role)) {
      throw new ForbiddenException('Only tenant admins can assign tenant admin role');
    }

    if (dto.role != null) {
      user.role = dto.role;
      if (dto.role === UserRole.TENANT_ADMIN) {
        user.store = null;
        user.panelPermissions = null;
      } else {
        user.store = await this.resolveStoreForUserAssignment(
          store.tenant.id,
          store,
          isTenantAdminRole(actor.role) ? dto.storeId : store.id,
        );
      }
    } else if (
      dto.storeId != null &&
      isTenantAdminRole(actor.role) &&
      !isTenantAdminRole(user.role)
    ) {
      user.store = await this.resolveStoreForUserAssignment(
        store.tenant.id,
        store,
        dto.storeId,
      );
    }

    if (dto.panelPermissions !== undefined) {
      if (!isTenantAdminRole(actor.role)) {
        throw new ForbiddenException('Only tenant admins can change permissions');
      }
      if (!isTenantAdminRole(user.role)) {
        user.panelPermissions = sanitizePanelPermissions(dto.panelPermissions);
      }
    }

    if (dto.name != null) user.name = dto.name.trim();
    if (dto.email != null) {
      const email = dto.email.trim().toLowerCase();
      const dup = await this.userRepository.findOne({
        where: { tenant: { id: user.tenant.id }, email },
      });
      if (dup && dup.id !== user.id) {
        throw new ConflictException('A user with this email already exists for this account');
      }
      user.email = email;
    }
    if (dto.active != null) user.active = dto.active;
    if (dto.changedPassword != null) user.changedPassword = dto.changedPassword;

    if (dto.password != null && dto.password.trim().length >= 6) {
      user.password = await bcrypt.hash(dto.password.trim(), 10);
    }

    await this.userRepository.save(user);

    const full = await this.userRepository.findOne({
      where: { id: user.id },
      relations: ['store', 'tenant'],
    });
    if (!full) {
      throw new NotFoundException('User not found');
    }
    return this.sanitizeUserResponse(full);
  }

  async removeStoreUser(storeId: string, userId: string, actor: AuthUserPayload) {
    const store = await this.storeRepository.findOne({
      where: { id: storeId },
      relations: ['tenant'],
    });
    if (!store?.tenant) {
      throw new NotFoundException('Store not found');
    }

    this.assertCanManageStoreUsers(actor, store);

    if (userId === actor.id) {
      throw new BadRequestException('You cannot remove your own user');
    }

    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['store', 'tenant'],
    });
    if (!user || user.tenant.id !== store.tenant.id) {
      throw new NotFoundException('User not found');
    }

    if (isTenantAdminRole(user.role) && user.store == null) {
      const adminCount = await this.userRepository.count({
        where: { tenant: { id: store.tenant.id }, role: UserRole.TENANT_ADMIN },
      });
      if (adminCount <= 1) {
        throw new BadRequestException('Cannot remove the last tenant admin');
      }
    }

    await this.userRepository.remove(user);
  }
}

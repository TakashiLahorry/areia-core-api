import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Tenant } from './entities/tenant.entity';
import { User } from '@/users/entities/user.entity';
import { Store } from '@/stores/entities/store.entity';
import { formatCpfCnpj, generateUniqueAccessCode, generateUniqueStoreSlug, onlyNumbers } from '@/util/base.util';
import { Repository } from 'typeorm';

import * as bcrypt from "bcrypt";
import { StoreConfig } from '@/store-configs/entities/store-config.entity';
import { UserRole } from '@/types/enums/user-role.enum';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) { }

  async create(createTenantDto: CreateTenantDto) {
    const adminName = process.env.ADMIN_NAME?.trim();
    const adminPassword = process.env.ADMIN_PASSWORD;

    const existingTenant = await this.tenantRepository.findOne({
      where: [
        { document: createTenantDto.document },
        { email: createTenantDto.email },
      ],
    });

    if (existingTenant) {
      throw new ConflictException(
        "A tenant with the same document or email already exists",
      );
    }

    if (!adminName || !adminPassword) {
      throw new NotFoundException("ADMIN_NAME and ADMIN_PASSWORD must be set in environment variables");
    }

    return this.tenantRepository.manager.transaction(async (manager) => {
      const tenantRepository = manager.getRepository(Tenant);
      const storeRepository = manager.getRepository(Store);
      const userRepository = manager.getRepository(User);
      const storeConfigRepository = manager.getRepository(StoreConfig);

      const createTenant = tenantRepository.create({
        ...createTenantDto,
        active: createTenantDto.active ?? false,
      });

      const tenant = await tenantRepository.save(createTenant);
      const defaultStoreName = `LOJA_${onlyNumbers(tenant.document)}`;;
      const storeSlug = await generateUniqueStoreSlug(storeRepository, defaultStoreName);

      const defaultStore = storeRepository.create({
        tenant: tenant,
        name: defaultStoreName,
        slug: storeSlug,
        subdomain: storeSlug,
        active: true,
      });

      await storeRepository.save(defaultStore);

      await storeConfigRepository.save(
        storeConfigRepository.create({
          store: { id: defaultStore.id },
        })
      );

      const accessCode = await generateUniqueAccessCode(this.userRepository);

      const defaultUser = userRepository.create({
        tenant: tenant,
        name: adminName,
        accessCode,
        active: true,
        changedPassword: false,
        email: tenant.email,
        role: UserRole.TENANT_ADMIN,
        store: null,
        panelPermissions: null,
      });

      defaultUser.password = await bcrypt.hash(adminPassword, 10);

      await userRepository.save(defaultUser);

      const user = {
        name: adminName,
        accessCode,
        active: true,
        adminPassword,
        changedPassword: false,
        email: tenant.email,
      }

      return {
        tenant,
        user
      };
    });
  }

  async findAll() {
    return await this.tenantRepository.find({ order: { createdAt: "ASC" } });
  }

  async findOne(id: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id },
    });

    if (!tenant) throw new NotFoundException("Tenant not found");

    return tenant;
  }

  async update(id: string, updateTenantDto: UpdateTenantDto) {
    const tenant = await this.tenantRepository.findOne({ where: { id } });
    if (!tenant) throw new NotFoundException("Tenant not found");

    const updatedTenant = this.tenantRepository.merge(tenant, updateTenantDto);
    return await this.tenantRepository.save(updatedTenant);
  }

  async updateByDocument(document: string, updateTenantDto: UpdateTenantDto) {
    document = formatCpfCnpj(document);

    const tenant = await this.tenantRepository.findOne({ where: {} });
    if (!tenant) throw new NotFoundException("Tenant not found");

    const updatedTenant = this.tenantRepository.merge(tenant, updateTenantDto);
    return await this.tenantRepository.save(updatedTenant);
  }

  async remove(id: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id },
    });

    if (!tenant) throw new NotFoundException("Tenant not found");

    await this.tenantRepository.remove(tenant);

    return { message: "Tenant removed successfully" };
  }
}

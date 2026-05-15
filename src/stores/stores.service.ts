import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Store } from './entities/store.entity';
import { Repository } from 'typeorm';
import { Tenant } from '@/tenants/entities/tenant.entity';
import { generateUniqueStoreSlug } from '@/util/base.util';
import { toLicenseResponse } from '@/license/license-calendar.util';
import { AuthUserPayload } from '@/users/users.service';
import { isTenantAdminRole } from '@/types/interfaces/panel-permissions';
import { UserRole } from '@/types/enums/user-role.enum';
import { License } from '@/license/entities/license.entity';
import { StoreConfig } from '@/store-configs/entities/store-config.entity';
import type { LicenseFeatures } from '@/types/interfaces/license';

const defaultLicenseFeatures = (): LicenseFeatures => ({
  financial: false,
  whatsapp: false,
  mercadopago: false,
  multiStore: false,
  maxStores: 1,
});

@Injectable()
export class StoresService {
  constructor(
    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,

    @InjectRepository(License)
    private readonly licenseRepository: Repository<License>,

    @InjectRepository(StoreConfig)
    private readonly storeConfigRepository: Repository<StoreConfig>,
  ) { }

  async create(id: string, createStoreDto: CreateStoreDto) {
    const tenant = await this.tenantRepository.findOne({
      where: { id },
      relations: ['license'],
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const existingCount = await this.storeRepository.count({
      where: { tenant: { id } },
    });

    const license = tenant.license
      ?? (await this.licenseRepository.findOne({ where: { tenant: { id } } }));
    const features: LicenseFeatures = {
      ...defaultLicenseFeatures(),
      ...(license?.features ?? {}),
    };
    const maxStores = Math.max(1, features.maxStores ?? 1);

    if (existingCount >= maxStores) {
      throw new BadRequestException(
        `Limite de lojas atingido (${maxStores}). Ajuste a licença para permitir mais lojas.`,
      );
    }
    if (existingCount >= 1 && !features.multiStore) {
      throw new ForbiddenException(
        'Recurso multi-loja não está habilitado na licença desta conta.',
      );
    }

    if (!createStoreDto.slug?.trim()) {
      createStoreDto.slug = await generateUniqueStoreSlug(
        this.storeRepository,
        createStoreDto.name,
      );
    }

    const store = this.storeRepository.create({
      ...createStoreDto,
      subdomain: createStoreDto.slug,
      tenant,
    });

    const saved = await this.storeRepository.save(store);

    await this.storeConfigRepository.save(
      this.storeConfigRepository.create({
        store: { id: saved.id },
      }),
    );

    return saved;
  }

  async findAll(id: string) {
    const stores = await this.storeRepository.find({
      where: { tenant: { id } },
      relations: ['tenant', 'tenant.license', 'config'],
    });
    return stores.map((s) => this.attachLicenseResponse(s));
  }

  async findOne(id: string) {
    const store = await this.storeRepository.findOne({
      where: { id },
      relations: ['tenant', 'tenant.license', 'config'],
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.attachLicenseResponse(store);
  }

  /**
   * Garante que o usuário autenticado pode operar no contexto da loja (mesmo tenant; store_user só na própria loja).
   */
  async requireForAuthenticatedUser(storeId: string, user: AuthUserPayload) {
    const store = await this.storeRepository.findOne({
      where: { id: storeId },
      relations: ['tenant', 'tenant.license', 'config'],
    });
    if (!store) {
      throw new NotFoundException('Store not found');
    }
    if (store.tenant.id !== user.tenant) {
      throw new ForbiddenException('Store not accessible');
    }
    if (!isTenantAdminRole(user.role)) {
      if (user.role === UserRole.STORE_USER && user.storeId !== storeId) {
        throw new ForbiddenException('Store not accessible');
      }
      if (user.role !== UserRole.STORE_USER) {
        throw new ForbiddenException('Store not accessible');
      }
    }
    return this.attachLicenseResponse(store);
  }

  /** Expõe dias restantes e data efetiva de expiração no JSON da licença (somente leitura). */
  private attachLicenseResponse(store: Store): Store {
    const license = store.tenant?.license;
    if (license && store.tenant) {
      (store.tenant as unknown as { license: ReturnType<typeof toLicenseResponse> }).license =
        toLicenseResponse(license);
    }
    return store;
  }

  async findBySlug(slug: string) {
    const store = await this.storeRepository.findOne({ where: { slug: slug }, relations: ['tenant', 'config', 'categories', 'products'] });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store;
  }

  async update(id: string, updateStoreDto: UpdateStoreDto) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const existsingStoreWithSlug = await this.storeRepository.findOne({ where: { slug: updateStoreDto.slug } });
    if (existsingStoreWithSlug && existsingStoreWithSlug.id !== id) {
      throw new ConflictException('Slug already in use by another store');
    }

    const updatedStore = this.storeRepository.merge(store, updateStoreDto);
    return this.storeRepository.save(updatedStore);
  }

  async remove(id: string) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.storeRepository.remove(store);
  }
}

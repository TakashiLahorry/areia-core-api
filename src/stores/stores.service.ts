import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Store } from './entities/store.entity';
import { Repository } from 'typeorm';
import { Tenant } from '@/tenants/entities/tenant.entity';
import { generateUniqueStoreSlug } from '@/util/base.util';
import { toLicenseResponse } from '@/license/license-calendar.util';

@Injectable()
export class StoresService {
  constructor(
    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,
  ) { }

  async create(id: string, createStoreDto: CreateStoreDto) {
    const tenant = await this.tenantRepository.findOne({ where: { id } });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    createStoreDto.slug = await generateUniqueStoreSlug(this.storeRepository, createStoreDto.name);

    const store = this.storeRepository.create({
      ...createStoreDto,
      subdomain: createStoreDto.slug,
      tenant,
    });

    return this.storeRepository.save(store);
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

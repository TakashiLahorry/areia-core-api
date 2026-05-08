import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Store } from './entities/store.entity';
import { Repository } from 'typeorm';
import { Tenant } from '@/tenants/entities/tenant.entity';
import { generateUniqueStoreSlug } from '@/util/base.util';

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
    return this.storeRepository.find({ where: { tenant: { id } }, relations: ['tenant', 'tenant.license', 'config'] });
  }

  async findOne(id: string) {
    const store = await this.storeRepository.findOne({ where: { id }, relations: ['tenant', 'config'] });
    if (!store) {
      throw new NotFoundException('Store not found');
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

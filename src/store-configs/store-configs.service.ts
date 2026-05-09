import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateStoreConfigDto } from './dto/create-store-config.dto';
import { UpdateStoreConfigDto } from './dto/update-store-config.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { StoreConfig } from './entities/store-config.entity';
import { Repository } from 'typeorm';
import { Store } from '@/stores/entities/store.entity';

@Injectable()
export class StoreConfigsService {
  constructor(
    @InjectRepository(StoreConfig)
    private readonly storeConfigRepository: Repository<StoreConfig>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,
  ) { }

  async create(id: string, createStoreConfigDto: CreateStoreConfigDto) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const existingConfig = await this.storeConfigRepository.findOne({
      where: { store: { id } },
    });
    if (existingConfig) {
      throw new ConflictException('Store already has a configuration');
    }

    const storeConfig = this.storeConfigRepository.create({
      ...createStoreConfigDto,
      store,
    });

    return this.storeConfigRepository.save(storeConfig);
  }

  async findOne(id: string) {
    const storeConfig = await this.storeConfigRepository.findOne({ where: { store: { id } } });
    if (!storeConfig) {
      throw new NotFoundException('Store config not found');
    }

    return storeConfig;
  }

  async update(id: string, updateStoreConfigDto: UpdateStoreConfigDto) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    console.log(updateStoreConfigDto)

    const storeConfig = await this.storeConfigRepository.findOne({ where: { store: { id } } });
    if (!storeConfig) {
      throw new NotFoundException('Store config not found');
    }

    const updatedStoreConfig = this.storeConfigRepository.merge(storeConfig, updateStoreConfigDto);
    return this.storeConfigRepository.save(updatedStoreConfig);
  }
}

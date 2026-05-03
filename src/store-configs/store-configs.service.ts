import { Injectable } from '@nestjs/common';
import { CreateStoreConfigDto } from './dto/create-store-config.dto';
import { UpdateStoreConfigDto } from './dto/update-store-config.dto';

@Injectable()
export class StoreConfigsService {
  create(createStoreConfigDto: CreateStoreConfigDto) {
    return 'This action adds a new storeConfig';
  }

  findAll() {
    return `This action returns all storeConfigs`;
  }

  findOne(id: number) {
    return `This action returns a #${id} storeConfig`;
  }

  update(id: number, updateStoreConfigDto: UpdateStoreConfigDto) {
    return `This action updates a #${id} storeConfig`;
  }

  remove(id: number) {
    return `This action removes a #${id} storeConfig`;
  }
}

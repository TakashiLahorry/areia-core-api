import { Module } from '@nestjs/common';
import { StoreConfigsService } from './store-configs.service';
import { StoreConfigsController } from './store-configs.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoreConfig } from './entities/store-config.entity';
import { Store } from '@/stores/entities/store.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([StoreConfig, Store]),
  ],
  controllers: [StoreConfigsController],
  providers: [StoreConfigsService],
})
export class StoreConfigsModule { }

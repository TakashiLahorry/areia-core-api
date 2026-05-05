import { Module } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CustomersController } from './customers.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './entities/customer.entity';
import { Store } from '@/stores/entities/store.entity';
import { StoreConfig } from '@/store-configs/entities/store-config.entity';
import { DefaultCustomerSeeder } from './customer.seed';

@Module({
  imports: [
    TypeOrmModule.forFeature([Customer, Store, StoreConfig])
  ],
  controllers: [CustomersController],
  providers: [CustomersService, DefaultCustomerSeeder],
})
export class CustomersModule { }

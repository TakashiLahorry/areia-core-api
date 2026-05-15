import { Module } from '@nestjs/common';
import { StoresService } from './stores.service';
import { StoresController } from './stores.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Store } from './entities/store.entity';
import { Tenant } from '@/tenants/entities/tenant.entity';
import { Category } from '@/categories/entities/category.entity';
import { Product } from '@/products/entities/product.entity';
import { PaymentForm } from '@/payment-forms/entities/payment-form.entity';
import { License } from '@/license/entities/license.entity';
import { StoreConfig } from '@/store-configs/entities/store-config.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Store, Tenant, Category, Product, PaymentForm, License, StoreConfig]),
  ],
  controllers: [StoresController],
  providers: [StoresService],
  exports: [StoresService],
})
export class StoresModule { }

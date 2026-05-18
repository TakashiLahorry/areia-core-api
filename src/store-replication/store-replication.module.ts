import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '@/categories/entities/category.entity';
import { Product } from '@/products/entities/product.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';
import { Customer } from '@/customers/entities/customer.entity';
import { PaymentForm } from '@/payment-forms/entities/payment-form.entity';
import { PaymentPlan } from '@/payment_plans/entities/payment_plan.entity';
import { Store } from '@/stores/entities/store.entity';
import { StoresModule } from '@/stores/stores.module';
import { StoreReplicationController } from './store-replication.controller';
import { StoreReplicationService } from './store-replication.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Store,
      Category,
      Product,
      ProductVariant,
      Customer,
      PaymentForm,
      PaymentPlan,
    ]),
    StoresModule,
  ],
  controllers: [StoreReplicationController],
  providers: [StoreReplicationService],
})
export class StoreReplicationModule {}

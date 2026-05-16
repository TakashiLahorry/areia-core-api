import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { Store } from '@/stores/entities/store.entity';
import { Customer } from '@/customers/entities/customer.entity';
import { Product } from '@/products/entities/product.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';
import { OrderItem } from '@/order-items/entities/order-item.entity';
import { AccountsReceivable } from '@/accounts_receivable/entities/accounts_receivable.entity';
import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { EvolutionModule } from '@/evolution/evolution.module';
import { User } from '@/users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      Store,
      User,
      Customer,
      Product,
      ProductVariant,
      OrderItem,
      AccountsReceivable,
      AccountsReceivableInfo,
    ]),
    EvolutionModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule { }

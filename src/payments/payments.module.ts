import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Payment } from './entities/payment.entity';
import { Order } from '@/orders/entities/order.entity';
import { PaymentInfo } from '@/payment-infos/entities/payment-info.entity';
import { PaymentForm } from '@/payment-forms/entities/payment-form.entity';
import { Store } from '@/stores/entities/store.entity';
import { Product } from '@/products/entities/product.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, Order, PaymentInfo, PaymentForm, Store, Product, ProductVariant]),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule { }

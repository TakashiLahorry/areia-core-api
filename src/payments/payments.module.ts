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
import { AccountsReceivable } from '@/accounts_receivable/entities/accounts_receivable.entity';
import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { MercadopagoModule } from '@/gateways/mercadopago/mercadopago.module';
import { User } from '@/users/entities/user.entity';

@Module({
  imports: [
    MercadopagoModule,
    TypeOrmModule.forFeature([
      Payment,
      User,
      Order,
      PaymentInfo,
      PaymentForm,
      Store,
      Product,
      ProductVariant,
      AccountsReceivable,
      AccountsReceivableInfo,
    ]),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
})
export class PaymentsModule { }

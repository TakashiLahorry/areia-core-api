import { Module } from '@nestjs/common';
import { AccountsReceivableService } from './accounts_receivable.service';
import { AccountsReceivableController } from './accounts_receivable.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsReceivable } from './entities/accounts_receivable.entity';
import { Store } from '@/stores/entities/store.entity';
import { Order } from '@/orders/entities/order.entity';
import { Customer } from '@/customers/entities/customer.entity';
import { PaymentPlan } from '@/payment_plans/entities/payment_plan.entity';
import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { StoreConfig } from '@/store-configs/entities/store-config.entity';
import { PdfRendererService } from '@/documents/pdf-renderer.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AccountsReceivable,
      AccountsReceivableInfo,
      Store,
      Order,
      Customer,
      PaymentPlan,
      StoreConfig,
    ]),
  ],
  controllers: [AccountsReceivableController],
  providers: [AccountsReceivableService, PdfRendererService],
  exports: [AccountsReceivableService],
})
export class AccountsReceivableModule { }

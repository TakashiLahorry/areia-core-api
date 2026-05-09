import { Module } from '@nestjs/common';
import { MercadopagoService } from './mercadopago.service';
import { WebhookController } from './webhook/webhook.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StoreConfig } from '@/store-configs/entities/store-config.entity';
import { Payment } from '@/payments/entities/payment.entity';
import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { Order } from '@/orders/entities/order.entity';
import { RealtimeModule } from '@/realtime/realtime.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([StoreConfig, Payment, AccountsReceivableInfo, Order]),
    RealtimeModule,
  ],
  providers: [MercadopagoService],
  controllers: [WebhookController],
  exports: [MercadopagoService],
})
export class MercadopagoModule {}

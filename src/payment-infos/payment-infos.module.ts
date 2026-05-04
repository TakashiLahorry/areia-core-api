import { Module } from '@nestjs/common';
import { PaymentInfosService } from './payment-infos.service';
import { PaymentInfosController } from './payment-infos.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentInfo } from './entities/payment-info.entity';
import { Payment } from '@/payments/entities/payment.entity';
import { PaymentForm } from '@/payment-forms/entities/payment-form.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaymentInfo, Payment, PaymentForm]),
  ],
  controllers: [PaymentInfosController],
  providers: [PaymentInfosService],
})
export class PaymentInfosModule { }

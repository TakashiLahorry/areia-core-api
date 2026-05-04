import { Module } from '@nestjs/common';
import { PaymentFormsService } from './payment-forms.service';
import { PaymentFormsController } from './payment-forms.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentForm } from './entities/payment-form.entity';
import { Store } from '@/stores/entities/store.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaymentForm, Store]),
  ],
  controllers: [PaymentFormsController],
  providers: [PaymentFormsService],
})
export class PaymentFormsModule { }

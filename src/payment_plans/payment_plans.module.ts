import { Module } from '@nestjs/common';
import { PaymentPlansService } from './payment_plans.service';
import { PaymentPlansController } from './payment_plans.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentPlan } from './entities/payment_plan.entity';
import { Store } from '@/stores/entities/store.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PaymentPlan, Store])],
  controllers: [PaymentPlansController],
  providers: [PaymentPlansService],
})
export class PaymentPlansModule {}

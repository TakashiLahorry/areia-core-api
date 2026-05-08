import { Store } from '@/stores/entities/store.entity';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePaymentPlanDto } from './dto/create-payment_plan.dto';
import { UpdatePaymentPlanDto } from './dto/update-payment_plan.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { PaymentPlan } from './entities/payment_plan.entity';
import { Repository } from 'typeorm';

@Injectable()
export class PaymentPlansService {
  constructor(
    @InjectRepository(PaymentPlan)
    private readonly paymentPlanRepository: Repository<PaymentPlan>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,
  ) {}

  async create(id: string, createPaymentPlanDto: CreatePaymentPlanDto) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const paymentPlan = this.paymentPlanRepository.create({
      ...createPaymentPlanDto,
      store,
    });

    return this.paymentPlanRepository.save(paymentPlan);
  }

  async findAll(id: string) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.paymentPlanRepository.find({
      where: { store: { id } },
      relations: ['store'],
    });
  }

  async findOne(id: string) {
    const paymentPlan = await this.paymentPlanRepository.findOne({
      where: { id },
      relations: ['store'],
    });
    if (!paymentPlan) {
      throw new NotFoundException('Payment plan not found');
    }

    return paymentPlan;
  }

  async update(id: string, updatePaymentPlanDto: UpdatePaymentPlanDto) {
    const paymentPlan = await this.paymentPlanRepository.findOne({ where: { id } });
    if (!paymentPlan) {
      throw new NotFoundException('Payment plan not found');
    }

    const updatedPaymentPlan = this.paymentPlanRepository.merge(paymentPlan, updatePaymentPlanDto);
    return this.paymentPlanRepository.save(updatedPaymentPlan);
  }

  async remove(id: string) {
    const paymentPlan = await this.paymentPlanRepository.findOne({ where: { id } });
    if (!paymentPlan) {
      throw new NotFoundException('Payment plan not found');
    }

    return this.paymentPlanRepository.remove(paymentPlan);
  }
}

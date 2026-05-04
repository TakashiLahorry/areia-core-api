import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePaymentFormDto } from './dto/create-payment-form.dto';
import { UpdatePaymentFormDto } from './dto/update-payment-form.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { PaymentForm } from './entities/payment-form.entity';
import { Repository } from 'typeorm';
import { Store } from '@/stores/entities/store.entity';

@Injectable()
export class PaymentFormsService {
  constructor(
    @InjectRepository(PaymentForm)
    private readonly paymentFormRepository: Repository<PaymentForm>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,
  ) { }

  async create(id: string, createPaymentFormDto: CreatePaymentFormDto) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const paymentForm = this.paymentFormRepository.create({
      ...createPaymentFormDto,
      store,
    });

    return this.paymentFormRepository.save(paymentForm);
  }

  async findAll(id: string) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.paymentFormRepository.find({ where: { store: { id } }, relations: ["store"] });
  }

  async findOne(id: string) {
    const paymentForm = await this.paymentFormRepository.findOne({ where: { id } });
    if (!paymentForm) {
      throw new NotFoundException('Payment form not found');
    }

    return paymentForm;
  }

  async update(id: string, updatePaymentFormDto: UpdatePaymentFormDto) {
    const paymentForm = await this.paymentFormRepository.findOne({ where: { id } });
    if (!paymentForm) {
      throw new NotFoundException('Payment form not found');
    }

    const updatedPaymentForm = this.paymentFormRepository.merge(paymentForm, updatePaymentFormDto);
    return this.paymentFormRepository.save(updatedPaymentForm);
  }

  async remove(id: string) {
    const paymentForm = await this.paymentFormRepository.findOne({ where: { id } });
    if (!paymentForm) {
      throw new NotFoundException('Payment form not found');
    }

    return this.paymentFormRepository.remove(paymentForm);
  }
}

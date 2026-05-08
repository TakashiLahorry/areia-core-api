import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreatePaymentInfoDto } from './dto/create-payment-info.dto';
import { UpdatePaymentInfoDto } from './dto/update-payment-info.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { PaymentInfo } from './entities/payment-info.entity';
import { Repository } from 'typeorm';
import { Payment } from '@/payments/entities/payment.entity';
import { PaymentForm } from '@/payment-forms/entities/payment-form.entity';

@Injectable()
export class PaymentInfosService {
  constructor(
    @InjectRepository(PaymentInfo)
    private readonly paymentInfoRepository: Repository<PaymentInfo>,

    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,

    @InjectRepository(PaymentForm)
    private readonly paymentFormRepository: Repository<PaymentForm>,
  ) { }

  async create(id: string, createPaymentInfoDto: CreatePaymentInfoDto) {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['order', 'order.store'],
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    if (!payment.order) {
      throw new ConflictException('Payment info operations are only available for order payments');
    }

    const paymentForm = await this.paymentFormRepository.findOne({
      where: { id: createPaymentInfoDto.paymentForm },
      relations: ['store'],
    });
    if (!paymentForm) {
      throw new NotFoundException('Payment form not found');
    }

    if (paymentForm.store.id !== payment.order.store.id) {
      throw new ConflictException('Payment form does not belong to this payment store');
    }

    const paymentInfo = this.paymentInfoRepository.create({
      payment,
      paymentForm,
      amount: createPaymentInfoDto.amount,
    });

    return this.paymentInfoRepository.save(paymentInfo);
  }

  async findAll(id: string) {
    const payment = await this.paymentRepository.findOne({ where: { id } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return this.paymentInfoRepository.find({
      where: { payment: { id } },
      relations: ['payment', 'paymentForm'],
    });
  }

  async findOne(id: string) {
    const paymentInfo = await this.paymentInfoRepository.findOne({
      where: { id },
      relations: ['payment', 'payment.order', 'paymentForm'],
    });
    if (!paymentInfo) {
      throw new NotFoundException('Payment info not found');
    }
    const paymentOrder = paymentInfo.payment.order;
    if (!paymentOrder) {
      throw new ConflictException('Payment info operations are only available for order payments');
    }

    return paymentInfo;
  }

  async update(id: string, updatePaymentInfoDto: UpdatePaymentInfoDto) {
    const paymentInfo = await this.paymentInfoRepository.findOne({
      where: { id },
      relations: ['payment', 'payment.order', 'payment.order.store', 'paymentForm'],
    });
    if (!paymentInfo) {
      throw new NotFoundException('Payment info not found');
    }
    const paymentOrder = paymentInfo.payment.order;
    if (!paymentOrder) {
      throw new ConflictException('Payment info operations are only available for order payments');
    }

    if (updatePaymentInfoDto.paymentForm) {
      const paymentForm = await this.paymentFormRepository.findOne({
        where: { id: updatePaymentInfoDto.paymentForm },
        relations: ['store'],
      });
      if (!paymentForm) {
        throw new NotFoundException('Payment form not found');
      }

      if (paymentForm.store.id !== paymentOrder.store.id) {
        throw new ConflictException('Payment form does not belong to this payment store');
      }

      paymentInfo.paymentForm = paymentForm;
    }

    if (updatePaymentInfoDto.payment) {
      const payment = await this.paymentRepository.findOne({
        where: { id: updatePaymentInfoDto.payment },
        relations: ['order', 'order.store'],
      });
      if (!payment) {
        throw new NotFoundException('Payment not found');
      }
      if (!payment.order) {
        throw new ConflictException('Payment info operations are only available for order payments');
      }

      const expectedStoreId = paymentInfo.paymentForm.store.id;
      if (payment.order.store.id !== expectedStoreId) {
        throw new ConflictException('Payment does not belong to the same store as payment form');
      }

      paymentInfo.payment = payment;
    }

    paymentInfo.amount = updatePaymentInfoDto.amount ?? paymentInfo.amount;

    return this.paymentInfoRepository.save(paymentInfo);
  }

  async remove(id: string) {
    const paymentInfo = await this.paymentInfoRepository.findOne({ where: { id } });
    if (!paymentInfo) {
      throw new NotFoundException('Payment info not found');
    }

    return this.paymentInfoRepository.remove(paymentInfo);
  }
}

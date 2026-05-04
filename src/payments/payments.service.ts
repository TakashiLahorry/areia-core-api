import { Order } from '@/orders/entities/order.entity';
import { OrderItem } from '@/order-items/entities/order-item.entity';
import { PaymentInfo } from '@/payment-infos/entities/payment-info.entity';
import { PaymentForm } from '@/payment-forms/entities/payment-form.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';
import { Product } from '@/products/entities/product.entity';
import { Store } from '@/stores/entities/store.entity';
import { OrderStatus } from '@/types/enums/order.enum';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { EntityManager, Repository } from 'typeorm';
import { Payment } from './entities/payment.entity';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,

    @InjectRepository(PaymentInfo)
    private readonly paymentInfoRepository: Repository<PaymentInfo>,

    @InjectRepository(PaymentForm)
    private readonly paymentFormRepository: Repository<PaymentForm>,

    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(ProductVariant)
    private readonly productVariantRepository: Repository<ProductVariant>,
  ) { }

  async create(orderId: string, createPaymentDto: CreatePaymentDto) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['store', 'items', 'items.product', 'items.variant'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const existingPayment = await this.paymentRepository.findOne({
      where: { order: { id: orderId } },
    });

    if (existingPayment) {
      throw new ConflictException('This order already has a payment registered');
    }

    if (!createPaymentDto.paymentInfos?.length) {
      throw new ConflictException('Payment must include at least one payment info');
    }

    return this.paymentRepository.manager.transaction(async manager => {
      const paymentRepo = manager.getRepository(Payment);
      const paymentInfoRepo = manager.getRepository(PaymentInfo);
      const orderRepo = manager.getRepository(Order);

      const payment = paymentRepo.create({
        order,
        totalPayable: createPaymentDto.totalPayable,
        discountType: createPaymentDto.discountType ?? 'fixed',
        discount: createPaymentDto.discount ?? 0,
        totalPaid: createPaymentDto.totalPaid,
        change: createPaymentDto.change ?? 0,
      });

      const savedPayment = await paymentRepo.save(payment);

      const paymentInfos: PaymentInfo[] = [];
      for (const info of createPaymentDto.paymentInfos) {
        const paymentForm = await this.paymentFormRepository.findOne({
          where: { id: info.paymentForm },
          relations: ['store'],
        });

        if (!paymentForm) {
          throw new NotFoundException(`Payment form not found: ${info.paymentForm}`);
        }

        if (paymentForm.store.id !== order.store.id) {
          throw new ConflictException('Payment form does not belong to this order store');
        }

        paymentInfos.push(
          paymentInfoRepo.create({
            payment: savedPayment,
            paymentForm,
            amount: info.amount,
          }),
        );
      }

      if (paymentInfos.length) {
        await paymentInfoRepo.save(paymentInfos);
      }

      if (order.status !== OrderStatus.DELIVERED) {
        await this.adjustStock(order.items, 'decrease', manager);
        order.status = OrderStatus.DELIVERED;
        order.updatedAt = new Date();
        await orderRepo.save(order);
      }

      return paymentRepo.findOne({
        where: { id: savedPayment.id },
        relations: ['order', 'order.customer', 'paymentInfos', 'paymentInfos.paymentForm'],
      });
    });
  }

  async findAll(storeId: string) {
    const store = await this.storeRepository.findOne({ where: { id: storeId } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.paymentRepository.find({
      where: { order: { store: { id: storeId } } },
      relations: ['order', 'order.customer', 'paymentInfos', 'paymentInfos.paymentForm'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['order', 'order.customer', 'paymentInfos', 'paymentInfos.paymentForm'],
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  async update(id: string, updatePaymentDto: UpdatePaymentDto) {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['order', 'order.store', 'paymentInfos'],
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return this.paymentRepository.manager.transaction(async manager => {
      const paymentRepo = manager.getRepository(Payment);
      const paymentInfoRepo = manager.getRepository(PaymentInfo);

      payment.totalPayable = updatePaymentDto.totalPayable ?? payment.totalPayable;
      payment.discountType = updatePaymentDto.discountType ?? payment.discountType;
      payment.discount = updatePaymentDto.discount ?? payment.discount;
      payment.totalPaid = updatePaymentDto.totalPaid ?? payment.totalPaid;
      payment.change = updatePaymentDto.change ?? payment.change;
      payment.updatedAt = new Date();

      await paymentRepo.save(payment);

      if (updatePaymentDto.paymentInfos) {
        if (!updatePaymentDto.paymentInfos.length) {
          throw new ConflictException('Payment must include at least one payment info');
        }

        if (payment.paymentInfos?.length) {
          await paymentInfoRepo.remove(payment.paymentInfos);
        }

        const nextPaymentInfos: PaymentInfo[] = [];
        for (const info of updatePaymentDto.paymentInfos) {
          const paymentForm = await this.paymentFormRepository.findOne({
            where: { id: info.paymentForm },
            relations: ['store'],
          });

          if (!paymentForm) {
            throw new NotFoundException(`Payment form not found: ${info.paymentForm}`);
          }

          if (paymentForm.store.id !== payment.order.store.id) {
            throw new ConflictException('Payment form does not belong to this order store');
          }

          nextPaymentInfos.push(
            paymentInfoRepo.create({
              payment,
              paymentForm,
              amount: info.amount,
            }),
          );
        }

        await paymentInfoRepo.save(nextPaymentInfos);
      }

      return paymentRepo.findOne({
        where: { id: payment.id },
        relations: ['order', 'order.customer', 'paymentInfos', 'paymentInfos.paymentForm'],
      });
    });
  }

  async remove(id: string) {
    const payment = await this.paymentRepository.findOne({ where: { id } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return this.paymentRepository.remove(payment);
  }

  private async adjustStock(items: OrderItem[], action: 'decrease' | 'increase', manager: EntityManager) {
    const productRepo = manager.getRepository(Product);
    const variantRepo = manager.getRepository(ProductVariant);

    for (const item of items) {
      if (item.variant) {
        const variant = await variantRepo.findOne({ where: { id: item.variant.id } });
        if (!variant) {
          throw new NotFoundException(`Variant not found: ${item.variant.id}`);
        }

        if (action === 'decrease') {
          if (variant.stock < item.quantity) {
            throw new ConflictException(`Insufficient variant stock: ${variant.name}`);
          }
          variant.stock -= item.quantity;
        } else {
          variant.stock += item.quantity;
        }

        await variantRepo.save(variant);
        continue;
      }

      const product = await productRepo.findOne({ where: { id: item.product.id } });
      if (!product) {
        throw new NotFoundException(`Product not found: ${item.product.id}`);
      }

      if (action === 'decrease') {
        if (product.stock < item.quantity) {
          throw new ConflictException(`Insufficient product stock: ${product.name}`);
        }
        product.stock -= item.quantity;
      } else {
        product.stock += item.quantity;
      }

      await productRepo.save(product);
    }
  }
}

import { AccountsReceivable } from '@/accounts_receivable/entities/accounts_receivable.entity';
import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { Order } from '@/orders/entities/order.entity';
import { OrderItem } from '@/order-items/entities/order-item.entity';
import { PaymentInfo } from '@/payment-infos/entities/payment-info.entity';
import { PaymentForm } from '@/payment-forms/entities/payment-form.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';
import { Product } from '@/products/entities/product.entity';
import { Store } from '@/stores/entities/store.entity';
import { OrderStatus } from '@/types/enums/order.enum';
import { PaymentFormType } from '@/types/enums/payment-form';
import { MercadopagoService } from '@/gateways/mercadopago/mercadopago.service';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { EntityManager, Repository } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { productValidatesStock } from '@/util/product-stock.util';
import { User } from '@/users/entities/user.entity';
import { AuthUserPayload } from '@/users/users.service';
import { resolveUserForStoreAction } from '@/users/user-store-access.util';
const PAYMENT_AMOUNT_EPS = 0.02;

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,

    @InjectRepository(PaymentForm)
    private readonly paymentFormRepository: Repository<PaymentForm>,

    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(AccountsReceivableInfo)
    private readonly accountsReceivableInfoRepository: Repository<AccountsReceivableInfo>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    private readonly mercadopagoService: MercadopagoService,
  ) { }

  private assertCreatePaymentTotals(dto: CreatePaymentDto) {
    const splits = dto.paymentInfos ?? [];
    const sumSplits = splits.reduce((s, row) => s + Number(row.amount), 0);
    const totalPaid = Number(dto.totalPaid);
    if (Math.abs(sumSplits - totalPaid) > PAYMENT_AMOUNT_EPS) {
      throw new ConflictException('totalPaid must match the sum of payment splits');
    }
    const totalPayable = Number(dto.totalPayable);
    if (totalPaid + PAYMENT_AMOUNT_EPS < totalPayable) {
      throw new ConflictException('Amount received is less than the amount due');
    }
  }

  async create(
    orderId: string,
    createPaymentDto: CreatePaymentDto,
    actor?: AuthUserPayload,
  ) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['store', 'store.tenant', 'items', 'items.product', 'items.variant'],
    });

    if (!order) {
      return this.createAccountsReceivablePayment(createPaymentDto, orderId, actor);
    }

    if (order.status === OrderStatus.FINALIZED) {
      throw new ConflictException('Finalized orders must be received by installment flow');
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

    this.assertCreatePaymentTotals(createPaymentDto);

    const mercadopagoEnabledForStore = await this.isMercadoPagoEnabledForStore(
      order.store.id,
    );

    const receivedBy = await resolveUserForStoreAction(
      this.userRepository,
      actor,
      order.store,
      { required: true },
    );

    const transactionResult = await this.paymentRepository.manager.transaction(async manager => {
      const paymentRepo = manager.getRepository(Payment);
      const paymentInfoRepo = manager.getRepository(PaymentInfo);
      const orderRepo = manager.getRepository(Order);

      const payment = paymentRepo.create({
        order,
        receivedBy,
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

      const pixInfo = this.findPixPaymentInfo(paymentInfos);
      const shouldCreateGatewayPixPayment =
        Boolean(pixInfo) && mercadopagoEnabledForStore;

      if (!shouldCreateGatewayPixPayment && order.status !== OrderStatus.FINALIZED) {
        await this.adjustStock(order.items, 'decrease', manager);
        order.status = OrderStatus.FINALIZED;
        order.updatedAt = new Date();
        await orderRepo.save(order);
      }

      const resultPayment = await paymentRepo.findOne({
        where: { id: savedPayment.id },
        relations: [
          'order',
          'order.customer',
          'order.seller',
          'receivedBy',
          'accountsReceivable',
          'accountsReceivableInfo',
          'paymentInfos',
          'paymentInfos.paymentForm',
        ],
      });

      if (!resultPayment) {
        throw new NotFoundException('Payment not found after create');
      }

      if (!shouldCreateGatewayPixPayment) {
        return {
          payment: resultPayment,
          pixRequest: null,
        };
      }

      if (!pixInfo) {
        throw new ConflictException('PIX payment info not found');
      }

      return {
        payment: resultPayment,
        pixRequest: {
          paymentId: resultPayment.id,
          storeId: order.store.id,
          amount: Number(pixInfo.amount),
          payerEmail: order.customer?.email ?? null,
          description: `Pagamento do pedido ${order.code || order.id}`,
          orderId: order.id,
        },
      };
    });

    if (!transactionResult.pixRequest) {
      return transactionResult.payment;
    }

    const pixPayment = await this.mercadopagoService.createPixPayment(
      transactionResult.pixRequest,
    );

    return {
      ...transactionResult.payment,
      pix: pixPayment,
    };
  }

  async receiveInstallment(
    installmentId: string,
    createPaymentDto: CreatePaymentDto,
    actor?: AuthUserPayload,
  ) {
    return this.createAccountsReceivablePayment(
      { ...createPaymentDto, accountsReceivableInfo: installmentId },
      installmentId,
      actor,
    );
  }

  async findAll(storeId: string, filters?: { receivedById?: string }) {
    const store = await this.storeRepository.findOne({ where: { id: storeId } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const receivedByFilter = filters?.receivedById
      ? { receivedBy: { id: filters.receivedById } }
      : {};

    const orderPayments = await this.paymentRepository.find({
      where: { order: { store: { id: storeId } }, ...receivedByFilter },
      relations: [
        'order',
        'order.customer',
        'order.seller',
        'receivedBy',
        'accountsReceivable',
        'accountsReceivable.order',
        'accountsReceivable.customer',
        'accountsReceivableInfo',
        'paymentInfos',
        'paymentInfos.paymentForm',
      ],
    });

    const arPayments = await this.paymentRepository.find({
      where: {
        accountsReceivable: { store: { id: storeId } },
        ...receivedByFilter,
      },
      relations: [
        'order',
        'order.customer',
        'order.seller',
        'receivedBy',
        'accountsReceivable',
        'accountsReceivable.order',
        'accountsReceivable.customer',
        'accountsReceivableInfo',
        'paymentInfos',
        'paymentInfos.paymentForm',
      ],
    });

    const merged = [...orderPayments, ...arPayments];
    merged.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    return merged;
  }

  async findOne(id: string) {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: [
        'order',
        'order.customer',
        'order.seller',
        'receivedBy',
        'accountsReceivable',
        'accountsReceivable.customer',
        'accountsReceivable.order',
        'accountsReceivableInfo',
        'paymentInfos',
        'paymentInfos.paymentForm',
      ],
    });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    return payment;
  }

  async update(id: string, updatePaymentDto: UpdatePaymentDto) {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['order', 'order.store', 'accountsReceivable', 'accountsReceivable.store', 'accountsReceivableInfo', 'paymentInfos'],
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

          const paymentStoreId = payment.order?.store?.id ?? payment.accountsReceivable?.store?.id;
          if (!paymentStoreId || paymentForm.store.id !== paymentStoreId) {
            throw new ConflictException('Payment form does not belong to this payment store');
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
        relations: [
          'order',
          'order.customer',
          'accountsReceivable',
          'accountsReceivable.customer',
          'accountsReceivableInfo',
          'paymentInfos',
          'paymentInfos.paymentForm',
        ],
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

  async cancelPixPayment(id: string) {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: ['order', 'order.store', 'accountsReceivable', 'accountsReceivable.store'],
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const storeId =
      payment.order?.store?.id ?? payment.accountsReceivable?.store?.id ?? null;

    if (!storeId) {
      throw new NotFoundException('Payment store not found');
    }

    return this.mercadopagoService.cancelPixPayment({
      localPaymentId: payment.id,
      storeId,
    });
  }

  async regeneratePixPayment(id: string) {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: [
        'order',
        'order.store',
        'order.customer',
        'accountsReceivable',
        'accountsReceivable.store',
        'accountsReceivable.order',
        'accountsReceivable.customer',
        'accountsReceivableInfo',
        'paymentInfos',
        'paymentInfos.paymentForm',
      ],
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const pixInfo = this.findPixPaymentInfo(payment.paymentInfos ?? []);
    if (!pixInfo) {
      throw new ConflictException('Payment does not contain PIX payment form');
    }

    if (payment.gatewayStatus === 'approved') {
      throw new ConflictException(
        'Approved PIX payment cannot be regenerated',
      );
    }

    const storeId =
      payment.order?.store?.id ?? payment.accountsReceivable?.store?.id ?? null;
    if (!storeId) {
      throw new NotFoundException('Payment store not found');
    }

    if (payment.gatewayPaymentId && payment.gatewayStatus !== 'cancelled') {
      await this.mercadopagoService.cancelPixPayment({
        localPaymentId: payment.id,
        storeId,
      });
    }

    const pixPayment = await this.mercadopagoService.createPixPayment({
      paymentId: payment.id,
      storeId,
      amount: Number(pixInfo.amount),
      payerEmail:
        payment.order?.customer?.email ??
        payment.accountsReceivable?.customer?.email ??
        null,
      description: payment.order
        ? `Pagamento do pedido ${payment.order.code || payment.order.id}`
        : `Recebimento da parcela ${payment.accountsReceivableInfo?.installment ?? '-'}/${payment.accountsReceivable?.installments ?? '-'}`,
      orderId:
        payment.order?.id ?? payment.accountsReceivable?.order?.id ?? null,
      installmentId: payment.accountsReceivableInfo?.id ?? null,
    });

    const refreshedPayment = await this.paymentRepository.findOne({
      where: { id: payment.id },
      relations: [
        'order',
        'order.customer',
        'accountsReceivable',
        'accountsReceivable.customer',
        'accountsReceivableInfo',
        'paymentInfos',
        'paymentInfos.paymentForm',
      ],
    });

    return {
      ...refreshedPayment,
      pix: pixPayment,
    };
  }

  private async createAccountsReceivablePayment(
    createPaymentDto: CreatePaymentDto,
    fallbackInstallmentId?: string,
    actor?: AuthUserPayload,
  ) {
    const installmentId = createPaymentDto.accountsReceivableInfo ?? fallbackInstallmentId;
    if (!installmentId) {
      throw new NotFoundException('Order not found');
    }

    const installment = await this.accountsReceivableInfoRepository.findOne({
      where: { id: installmentId },
      relations: ['accounts_receivable', 'accounts_receivable.store', 'accounts_receivable.store.tenant'],
    });
    if (!installment) {
      throw new NotFoundException('Accounts receivable installment not found');
    }

    if (installment.status === 'paid') {
      throw new ConflictException('Installment is already paid');
    }

    const existingPayment = await this.paymentRepository.findOne({
      where: { accountsReceivableInfo: { id: installment.id } },
    });
    if (existingPayment) {
      throw new ConflictException('This installment already has a payment registered');
    }

    if (!createPaymentDto.paymentInfos?.length) {
      throw new ConflictException('Payment must include at least one payment info');
    }

    this.assertCreatePaymentTotals(createPaymentDto);

    const mercadopagoEnabledForStore = await this.isMercadoPagoEnabledForStore(
      installment.accounts_receivable.store.id,
    );

    const receivedBy = await resolveUserForStoreAction(
      this.userRepository,
      actor,
      installment.accounts_receivable.store,
      { required: true },
    );

    const transactionResult = await this.paymentRepository.manager.transaction(async manager => {
      const paymentRepo = manager.getRepository(Payment);
      const paymentInfoRepo = manager.getRepository(PaymentInfo);
      const installmentRepo = manager.getRepository(AccountsReceivableInfo);
      const accountRepo = manager.getRepository(AccountsReceivable);

      const account = await accountRepo.findOne({
        where: { id: installment.accounts_receivable.id },
      });
      if (!account) {
        throw new NotFoundException('Accounts receivable not found');
      }

      const payment = paymentRepo.create({
        order: null,
        accountsReceivable: account,
        accountsReceivableInfo: installment,
        receivedBy,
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

        if (paymentForm.store.id !== installment.accounts_receivable.store.id) {
          throw new ConflictException('Payment form does not belong to this accounts receivable store');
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

      const resultPayment = await paymentRepo.findOne({
        where: { id: savedPayment.id },
        relations: [
          'order',
          'order.customer',
          'order.seller',
          'receivedBy',
          'accountsReceivable',
          'accountsReceivable.customer',
          'accountsReceivableInfo',
          'paymentInfos',
          'paymentInfos.paymentForm',
        ],
      });

      if (!resultPayment) {
        throw new NotFoundException('Payment not found after create');
      }

      const pixInfo = this.findPixPaymentInfo(paymentInfos);
      const shouldCreateGatewayPixPayment =
        Boolean(pixInfo) && mercadopagoEnabledForStore;
      if (shouldCreateGatewayPixPayment) {
        if (!pixInfo) {
          throw new ConflictException('PIX payment info not found');
        }

        return {
          payment: resultPayment,
          pixRequest: {
            paymentId: resultPayment.id,
            storeId: installment.accounts_receivable.store.id,
            amount: Number(pixInfo.amount),
            payerEmail: account.customer?.email ?? null,
            description: `Recebimento da parcela ${installment.installment}/${account.installments}`,
            installmentId: installment.id,
            orderId: account.order?.id ?? null,
          },
        };
      }

      installment.status = 'paid';
      installment.paymentDate = new Date();
      await installmentRepo.save(installment);

      return {
        payment: resultPayment,
        pixRequest: null,
      };
    });

    if (!transactionResult.pixRequest) {
      return transactionResult.payment;
    }

    const pixPayment = await this.mercadopagoService.createPixPayment(
      transactionResult.pixRequest,
    );

    return {
      ...transactionResult.payment,
      pix: pixPayment,
    };
  }

  private findPixPaymentInfo(paymentInfos: PaymentInfo[]) {
    return paymentInfos.find((info) =>
      this.isPixPaymentFormType(info.paymentForm?.type),
    );
  }

  private isPixPaymentFormType(type?: PaymentFormType | null) {
    return type === PaymentFormType.PIX;
  }

  private async isMercadoPagoEnabledForStore(storeId: string) {
    const store = await this.storeRepository.findOne({
      where: { id: storeId },
      relations: ['tenant', 'tenant.license'],
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store.tenant?.license?.features?.mercadopago ?? false;
  }

  private async adjustStock(items: OrderItem[], action: 'decrease' | 'increase', manager: EntityManager) {
    const productRepo = manager.getRepository(Product);
    const variantRepo = manager.getRepository(ProductVariant);

    for (const item of items) {
      if (item.variant) {
        const variant = await variantRepo.findOne({
          where: { id: item.variant.id },
          relations: ['product'],
        });
        if (!variant) {
          throw new NotFoundException(`Variant not found: ${item.variant.id}`);
        }

        if (action === 'decrease') {
          if (productValidatesStock(variant.product) && variant.stock < item.quantity) {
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
        if (productValidatesStock(product) && product.stock < item.quantity) {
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

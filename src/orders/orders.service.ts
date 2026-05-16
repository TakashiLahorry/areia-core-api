import { AccountsReceivable } from '@/accounts_receivable/entities/accounts_receivable.entity';
import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { EntityManager, Repository } from 'typeorm';
import { Store } from '@/stores/entities/store.entity';
import { Customer } from '@/customers/entities/customer.entity';
import { PaymentPlan } from '@/payment_plans/entities/payment_plan.entity';
import { Product } from '@/products/entities/product.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';
import { OrderItem } from '@/order-items/entities/order-item.entity';
import { OrderChannel, OrderFulfillment, OrderStatus } from '@/types/enums/order.enum';
import { generateUniqueOrderCode } from '@/util/base.util';
import { ManageOrderItemsDto } from './dto/manage-order-items.dto';
import { assertSufficientStockForOrder, productValidatesStock } from '@/util/product-stock.util';
import { applyCategoryPromoToUnitPrice } from '@/util/category-promo-price.util';
import { orderDiscountAmountBrl } from '@/util/order-discount.util';
import { EvolutionService } from '@/evolution/evolution.service';
import {
  buildOnlineOrderWhatsappMessage,
  isStoreEvolutionWhatsappRelayReady,
} from '@/util/order-online-whatsapp-message.util';
import { digitsOnly } from '@/util/brazil-contact.util';
import { User } from '@/users/entities/user.entity';
import { AuthUserPayload } from '@/users/users.service';
import { resolveSellerForOrder } from '@/users/user-store-access.util';
import { FindOptionsWhere } from 'typeorm';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    private readonly evolution: EvolutionService,
  ) { }

  async create(
    id: string,
    createOrderDto: CreateOrderDto,
    actor?: AuthUserPayload | null,
  ) {
    const store = await this.storeRepository.findOne({ where: { id }, relations: ['config', 'tenant'] });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const seller = await resolveSellerForOrder(
      this.userRepository,
      actor,
      store,
      createOrderDto.channel,
    );

    const offersDelivery = store.config?.offersDelivery === true;
    let fulfillment = createOrderDto.fulfillment ?? OrderFulfillment.PICKUP;

    if (createOrderDto.channel === OrderChannel.ONLINE) {
      if (!offersDelivery && fulfillment === OrderFulfillment.DELIVERY) {
        throw new BadRequestException('This store does not offer delivery');
      }
      if (!offersDelivery) {
        fulfillment = OrderFulfillment.PICKUP;
      }
    } else {
      fulfillment = OrderFulfillment.PICKUP;
    }

    // Se customer não foi fornecido, deve vir o customerPayload (pedido online)
    if (!createOrderDto.customer && !createOrderDto.customerPayload) {
      throw new ConflictException('Either customer ID or customerPayload must be provided');
    }

    if (!createOrderDto.items?.length) {
      throw new ConflictException('Order must have at least one item');
    }

    const result = await this.orderRepository.manager.transaction(async manager => {
      let customer: Customer;

      if (createOrderDto.customer) {
        const foundCustomer = await manager.getRepository(Customer).findOne({
          where: { id: createOrderDto.customer },
          relations: ['store'],
        });

        if (!foundCustomer) {
          throw new NotFoundException('Customer not found');
        }

        if (foundCustomer.store && foundCustomer.store.id !== store.id) {
          throw new ConflictException('Customer does not belong to this store');
        }

        customer = foundCustomer;
      } else {
        const customerRepo = manager.getRepository(Customer);
        const payload = createOrderDto.customerPayload!;

        if (payload.phoneIsWhatsapp) {
          payload.whatsapp = payload.phone;
        }

        const newCustomer = customerRepo.create({
          ...payload
        });

        customer = await customerRepo.save(newCustomer);
      }

      let paymentPlan: PaymentPlan | null = null;
      if (createOrderDto.paymentPlan) {
        const foundPlan = await manager.getRepository(PaymentPlan).findOne({
          where: { id: createOrderDto.paymentPlan },
          relations: ['store'],
        });
        if (!foundPlan) {
          throw new NotFoundException('Payment plan not found');
        }
        if (foundPlan.store.id !== store.id) {
          throw new ConflictException('Payment plan does not belong to this store');
        }
        paymentPlan = foundPlan;
      }

      const orderRepo = manager.getRepository(Order);
      const orderItemRepo = manager.getRepository(OrderItem);
      const productRepo = manager.getRepository(Product);
      const variantRepo = manager.getRepository(ProductVariant);

      const code = await generateUniqueOrderCode(orderRepo);
      const orderItems: OrderItem[] = [];
      let subtotal = 0;

      for (const item of createOrderDto.items) {
        const product = await productRepo.findOne({
          where: { id: item.product },
          relations: ['store', 'category'],
        });
        if (!product || product.store.id !== store.id) {
          throw new NotFoundException(`Product not found: ${item.product}`);
        }

        let variant: ProductVariant | null = null;
        let unitPrice = Number(product.price);

        if (item.variant) {
          variant = await variantRepo.findOne({
            where: { id: item.variant },
            relations: ['product', 'product.category'],
          });
          if (!variant || variant.product.id !== product.id) {
            throw new NotFoundException(`Variant not found for product: ${item.variant}`);
          }
          unitPrice = Number(variant.price);
          unitPrice = applyCategoryPromoToUnitPrice(unitPrice, variant.product);
        } else {
          unitPrice = applyCategoryPromoToUnitPrice(unitPrice, product);
        }

        assertSufficientStockForOrder(product, variant, item.quantity);

        const total = Number((unitPrice * item.quantity));
        subtotal += total;

        orderItems.push(
          orderItemRepo.create({
            product,
            variant: variant ?? undefined,
            quantity: item.quantity,
            unitPrice,
            total,
          }),
        );
      }

      subtotal = Number(subtotal);
      const discountType = createOrderDto.discountType ?? 'fixed';
      const discountRaw = Number((createOrderDto.discount ?? 0));
      const discountBrl = orderDiscountAmountBrl(subtotal, discountType, discountRaw);
      const deliveryFee =
        createOrderDto.channel === OrderChannel.ONLINE &&
        fulfillment === OrderFulfillment.DELIVERY &&
        offersDelivery
          ? Number((store.deliveryFee ?? 0))
          : 0;
      const total = Number(
        (Math.max(subtotal - discountBrl, 0) + deliveryFee),
      );
      const shouldGenerateReceivables = Boolean(paymentPlan?.generateInstallments) && Number(paymentPlan?.quantityInstallments ?? 0) > 1;
      const status = shouldGenerateReceivables
        ? OrderStatus.FINALIZED
        : (createOrderDto.status ?? OrderStatus.PENDING);

      const order = orderRepo.create({
        code,
        store,
        customer,
        paymentPlan,
        seller,
        status,
        channel: createOrderDto.channel,
        fulfillment,
        subtotal,
        discountType,
        discount: discountRaw,
        deliveryFee,
        total,
      });

      const savedOrder = await orderRepo.save(order);

      for (const item of orderItems) {
        item.order = savedOrder;
      }

      const savedItems = await orderItemRepo.save(orderItems);

      let accountsReceivableResult: unknown = undefined;
      if (shouldGenerateReceivables) {
        const downPaymentAmount = paymentPlan?.requiresDownPayment ? Number(paymentPlan.downPayment ?? 0) : 0;
        accountsReceivableResult = await this.createAccountsReceivableFromOrder(
          savedOrder,
          customer,
          paymentPlan!,
          Number(total),
          discountBrl,
          downPaymentAmount,
          manager,
        );
      }

      if (status === OrderStatus.DELIVERED || status === OrderStatus.FINALIZED) {
        await this.adjustStock(savedItems, 'decrease', manager);
      }

      const createdOrder = await orderRepo.findOne({
        where: { id: savedOrder.id },
        relations: [
          'customer',
          'paymentPlan',
          'seller',
          'items',
          'items.product',
          'items.variant',
        ],
      });

      if (!createdOrder) {
        throw new NotFoundException('Order not found after create');
      }

      return {
        ...createdOrder,
        accountsReceivable: accountsReceivableResult,
      };
    });

    if (createOrderDto.channel === OrderChannel.ONLINE) {
      const freshStore = await this.storeRepository.findOne({
        where: { id },
        relations: ['config', 'tenant'],
      });
      if (freshStore) {
        void this.trySendOnlineOrderWhatsapp(
          freshStore,
          result as Order & { items: OrderItem[]; customer: Customer },
          createOrderDto.onlinePaymentLabel?.trim() || 'A combinar',
        ).catch((err: unknown) => {
          this.logger.warn(`Online order WhatsApp notify failed: ${String(err)}`);
        });
      }
    }

    return result;
  }

  private async trySendOnlineOrderWhatsapp(
    store: Store,
    order: Order & { items: OrderItem[]; customer: Customer },
    paymentLabel: string,
  ): Promise<void> {
    const platformInstance = this.evolution.getSupportInstanceId();
    if (!platformInstance) {
      return;
    }
    if (
      !isStoreEvolutionWhatsappRelayReady({
        evolutionInstanceId: store.config?.evolutionInstanceId,
        evolutionInstanceStatus: store.config?.evolutionInstanceStatus,
        storeWhatsAppNumber: store.whatsAppNumber,
      })
    ) {
      return;
    }
    const dest = digitsOnly(store.whatsAppNumber ?? '');
    if (dest.length < 10) {
      return;
    }
    const cartHidesAnyPrice = order.items.some((it) => it.product?.showPriceInCatalog === false);
    const text = buildOnlineOrderWhatsappMessage({
      order,
      items: order.items,
      customer: order.customer,
      paymentLabel,
      cartHidesAnyPrice,
    });
    await this.evolution.sendText(platformInstance, { number: dest, text });
  }

  async findAll(id: string, filters?: { sellerId?: string }) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const where: FindOptionsWhere<Order> = { store: { id } };
    if (filters?.sellerId) {
      where.seller = { id: filters.sellerId };
    }

    return this.orderRepository.find({
      where,
      relations: [
        'customer',
        'paymentPlan',
        'seller',
        'items',
        'items.product',
        'items.variant',
      ],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: [
        'customer',
        'store',
        'paymentPlan',
        'seller',
        'items',
        'items.product',
        'items.variant',
      ],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async findByCode(code: string) {
    const order = await this.orderRepository.findOne({
      where: { code },
      relations: [
        'customer',
        'store',
        'paymentPlan',
        'seller',
        'items',
        'items.product',
        'items.variant',
      ],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async update(id: string, updateOrderDto: UpdateOrderDto) {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['store', 'items', 'items.product', 'items.variant'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === OrderStatus.FINALIZED && updateOrderDto.status && updateOrderDto.status !== OrderStatus.FINALIZED) {
      throw new ConflictException('Finalized orders cannot change status');
    }

    return this.orderRepository.manager.transaction(async manager => {
      const orderRepo = manager.getRepository(Order);

      if (updateOrderDto.customer) {
        const customer = await manager.getRepository(Customer).findOne({
          where: { id: updateOrderDto.customer },
          relations: ['store'],
        });

        if (!customer) {
          throw new NotFoundException('Customer not found');
        }

        if (customer.store && customer.store.id !== order.store.id) {
          throw new ConflictException('Customer does not belong to this store');
        }

        order.customer = customer;
      }

      if (updateOrderDto.paymentPlan !== undefined) {
        if (!updateOrderDto.paymentPlan) {
          order.paymentPlan = null;
        } else {
          const paymentPlan = await manager.getRepository(PaymentPlan).findOne({
            where: { id: updateOrderDto.paymentPlan },
            relations: ['store'],
          });

          if (!paymentPlan) {
            throw new NotFoundException('Payment plan not found');
          }

          if (paymentPlan.store.id !== order.store.id) {
            throw new ConflictException('Payment plan does not belong to this store');
          }

          order.paymentPlan = paymentPlan;
        }
      }

      const nextStatus = updateOrderDto.status ?? order.status;
      const wasDelivered = order.status === OrderStatus.DELIVERED || order.status === OrderStatus.FINALIZED;
      const willBeDelivered = nextStatus === OrderStatus.DELIVERED || nextStatus === OrderStatus.FINALIZED;
      const willBeCancelled = nextStatus === OrderStatus.CANCELLED;

      if (!wasDelivered && willBeDelivered) {
        await this.adjustStock(order.items, 'decrease', manager);
      }

      if (wasDelivered && willBeCancelled) {
        await this.adjustStock(order.items, 'increase', manager);
      }

      order.status = nextStatus;
      order.channel = updateOrderDto.channel ?? order.channel;
      if (updateOrderDto.fulfillment !== undefined) {
        order.fulfillment = updateOrderDto.fulfillment;
      }
      if (updateOrderDto.deliveryFee !== undefined) {
        order.deliveryFee = Number(updateOrderDto.deliveryFee);
      }
      if (updateOrderDto.discountType !== undefined) {
        order.discountType = updateOrderDto.discountType;
      }
      order.discount = Number((updateOrderDto.discount ?? order.discount ?? 0));
      const fee = Number(order.deliveryFee ?? 0);
      const discountBrl = orderDiscountAmountBrl(
        Number(order.subtotal),
        order.discountType,
        Number(order.discount ?? 0),
      );
      order.total = Number(
        (Math.max(Number(order.subtotal) - discountBrl, 0) + fee)
      );
      order.updatedAt = new Date();

      await orderRepo.save(order);

      return orderRepo.findOne({
        where: { id: order.id },
        relations: ['customer', 'store', 'paymentPlan', 'items', 'items.product', 'items.variant'],
      });
    });
  }

  async manageItems(id: string, manageOrderItemsDto: ManageOrderItemsDto) {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['store', 'items', 'items.product', 'items.variant'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (
      order.status === OrderStatus.DELIVERED
      || order.status === OrderStatus.FINALIZED
      || order.status === OrderStatus.CANCELLED
    ) {
      throw new ConflictException('Cannot change items from delivered or cancelled orders');
    }

    return this.orderRepository.manager.transaction(async manager => {
      const orderItemRepo = manager.getRepository(OrderItem);

      if (manageOrderItemsDto.remove?.length) {
        for (const itemId of manageOrderItemsDto.remove) {
          const item = await orderItemRepo.findOne({
            where: { id: itemId, order: { id: order.id } },
          });

          if (!item) {
            throw new NotFoundException(`Order item not found: ${itemId}`);
          }

          await orderItemRepo.remove(item);
        }
      }

      if (manageOrderItemsDto.update?.length) {
        for (const payload of manageOrderItemsDto.update) {
          const item = await orderItemRepo.findOne({
            where: { id: payload.id, order: { id: order.id } },
            relations: ['product', 'variant'],
          });

          if (!item) {
            throw new NotFoundException(`Order item not found: ${payload.id}`);
          }

          let product = item.product;
          let variant = item.variant;

          if (payload.product) {
            product = await this.requireProductFromStore(payload.product, order.store.id, manager);
            if (!payload.variant) {
              variant = undefined;
            }
          }

          if (payload.variant) {
            variant = await this.requireVariantFromProduct(payload.variant, product.id, manager);
          }

          const quantity = payload.quantity ?? item.quantity;
          let unitPrice = Number(variant ? variant.price : product.price);
          unitPrice = applyCategoryPromoToUnitPrice(
            unitPrice,
            variant ? variant.product : product,
          );
          const total = Number((unitPrice * quantity));

          assertSufficientStockForOrder(product, variant ?? undefined, quantity);

          const updatedItem = orderItemRepo.merge(item, {
            product,
            variant: variant ?? undefined,
            quantity,
            unitPrice,
            total,
            updatedAt: new Date(),
          });

          await orderItemRepo.save(updatedItem);
        }
      }

      if (manageOrderItemsDto.add?.length) {
        for (const payload of manageOrderItemsDto.add) {
          const product = await this.requireProductFromStore(payload.product, order.store.id, manager);
          let variant: ProductVariant | undefined = undefined;

          if (payload.variant) {
            variant = await this.requireVariantFromProduct(payload.variant, product.id, manager);
          }

          let unitPrice = Number(variant ? variant.price : product.price);
          unitPrice = applyCategoryPromoToUnitPrice(unitPrice, variant ? variant.product : product);
          const total = Number((unitPrice * payload.quantity));

          assertSufficientStockForOrder(product, variant, payload.quantity);

          const item = orderItemRepo.create({
            order,
            product,
            variant,
            quantity: payload.quantity,
            unitPrice,
            total,
          });

          await orderItemRepo.save(item);
        }
      }

      await this.refreshOrderTotals(order.id, manager);

      return manager.getRepository(Order).findOne({
        where: { id: order.id },
        relations: ['customer', 'store', 'paymentPlan', 'items', 'items.product', 'items.variant'],
      });
    });
  }

  async remove(id: string) {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['items', 'items.product', 'items.variant'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.orderRepository.manager.transaction(async manager => {
      const orderRepo = manager.getRepository(Order);

      if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.FINALIZED) {
        await this.adjustStock(order.items, 'increase', manager);
      }

      return orderRepo.remove(order);
    });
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

  private async refreshOrderTotals(orderId: string, manager: EntityManager) {
    const orderRepo = manager.getRepository(Order);
    const order = await orderRepo.findOne({
      where: { id: orderId },
      relations: ['items'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const subtotal = Number(
      order.items.reduce((acc, item) => acc + Number(item.total), 0),
    );

    order.subtotal = subtotal;
    const fee = Number(order.deliveryFee ?? 0);
    const discountBrl = orderDiscountAmountBrl(
      subtotal,
      order.discountType,
      Number(order.discount ?? 0),
    );
    order.total = Number(
      (Math.max(subtotal - discountBrl, 0) + fee),
    );
    order.updatedAt = new Date();

    await orderRepo.save(order);
  }

  private async createAccountsReceivableFromOrder(
    order: Order,
    customer: Customer,
    paymentPlan: PaymentPlan,
    amount: number,
    discount: number,
    downPaymentAmount: number,
    manager: EntityManager,
  ) {
    const accountsReceivableRepo = manager.getRepository(AccountsReceivable);
    const accountsReceivableInfoRepo = manager.getRepository(AccountsReceivableInfo);

    const existingAccount = await accountsReceivableRepo.findOne({
      where: { order: { id: order.id } },
      relations: ['store', 'order', 'customer', 'paymentPlan', 'accounts_receivable_info'],
    });
    if (existingAccount) {
      return {
        account: existingAccount,
        installments: existingAccount.accounts_receivable_info ?? [],
      };
    }

    const totalAmount = Number(Math.max(amount - downPaymentAmount, 0));
    const quantity = Number(paymentPlan.quantityInstallments ?? 1);
    const interval = Number(paymentPlan.installmentInterval ?? 0);

    const account = accountsReceivableRepo.create({
      store: order.store,
      order,
      customer,
      paymentPlan,
      installments: quantity,
      amount,
      discount,
      downPaymentAmount,
      totalAmount,
    });

    const savedAccount = await accountsReceivableRepo.save(account);

    const baseAmount = Number((totalAmount / quantity));
    const roundingDiff = Number((totalAmount - baseAmount * quantity));
    const now = new Date();

    const installments: AccountsReceivableInfo[] = [];
    for (let i = 1; i <= quantity; i++) {
      const dueDate = new Date(now);
      const daysToAdd = interval > 0 ? interval * i : 0;
      dueDate.setDate(dueDate.getDate() + daysToAdd);

      const installmentAmount = i === quantity
        ? Number((baseAmount + roundingDiff))
        : baseAmount;

      installments.push(
        accountsReceivableInfoRepo.create({
          accounts_receivable: savedAccount,
          installment: i,
          dueDate,
          amount: installmentAmount,
          penaltyFee: 0,
          interestFee: 0,
          totalAmount: installmentAmount,
          status: 'pending',
          paymentDate: null,
        }),
      );
    }

    const savedInstallments = await accountsReceivableInfoRepo.save(installments);

    return {
      account: savedAccount,
      installments: savedInstallments,
    };
  }


  private async requireProductFromStore(productId: string, storeId: string, manager: EntityManager) {
    const product = await manager.getRepository(Product).findOne({
      where: { id: productId },
      relations: ['store', 'category'],
    });

    if (!product || product.store.id !== storeId) {
      throw new NotFoundException(`Product not found: ${productId}`);
    }

    return product;
  }

  private async requireVariantFromProduct(variantId: string, productId: string, manager: EntityManager) {
    const variant = await manager.getRepository(ProductVariant).findOne({
      where: { id: variantId },
      relations: ['product', 'product.category'],
    });

    if (!variant || variant.product.id !== productId) {
      throw new NotFoundException(`Variant not found for product: ${variantId}`);
    }

    return variant;
  }
}

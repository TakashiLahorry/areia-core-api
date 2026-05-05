import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Order } from './entities/order.entity';
import { EntityManager, Repository } from 'typeorm';
import { Store } from '@/stores/entities/store.entity';
import { Customer } from '@/customers/entities/customer.entity';
import { Product } from '@/products/entities/product.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';
import { OrderItem } from '@/order-items/entities/order-item.entity';
import { OrderStatus } from '@/types/enums/order.enum';
import { generateUniqueOrderCode } from '@/util/base.util';
import { ManageOrderItemsDto } from './dto/manage-order-items.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
  ) { }

  async create(id: string, createOrderDto: CreateOrderDto) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    // Se customer não foi fornecido, deve vir o customerPayload (pedido online)
    if (!createOrderDto.customer && !createOrderDto.customerPayload) {
      throw new ConflictException('Either customer ID or customerPayload must be provided');
    }

    if (!createOrderDto.items?.length) {
      throw new ConflictException('Order must have at least one item');
    }

    return this.orderRepository.manager.transaction(async manager => {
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

      const orderRepo = manager.getRepository(Order);
      const orderItemRepo = manager.getRepository(OrderItem);
      const productRepo = manager.getRepository(Product);
      const variantRepo = manager.getRepository(ProductVariant);

      const code = await generateUniqueOrderCode(orderRepo);
      const orderItems: OrderItem[] = [];
      let subtotal = 0;

      for (const item of createOrderDto.items) {
        const product = await productRepo.findOne({ where: { id: item.product }, relations: ['store'] });
        if (!product || product.store.id !== store.id) {
          throw new NotFoundException(`Product not found: ${item.product}`);
        }

        let variant: ProductVariant | null = null;
        let unitPrice = Number(product.price);

        if (item.variant) {
          variant = await variantRepo.findOne({ where: { id: item.variant }, relations: ['product'] });
          if (!variant || variant.product.id !== product.id) {
            throw new NotFoundException(`Variant not found for product: ${item.variant}`);
          }
          unitPrice = Number(variant.price);
        }

        const total = Number((unitPrice * item.quantity).toFixed(2));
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

      subtotal = Number(subtotal.toFixed(2));
      const discount = Number((createOrderDto.discount ?? 0).toFixed(2));
      const total = Number(Math.max(subtotal - discount, 0).toFixed(2));
      const status = createOrderDto.status ?? OrderStatus.PENDING;

      const order = orderRepo.create({
        code,
        store,
        customer,
        status,
        channel: createOrderDto.channel,
        subtotal,
        discount,
        total,
      });

      const savedOrder = await orderRepo.save(order);

      for (const item of orderItems) {
        item.order = savedOrder;
      }

      const savedItems = await orderItemRepo.save(orderItems);

      if (status === OrderStatus.DELIVERED) {
        await this.adjustStock(savedItems, 'decrease', manager);
      }

      return orderRepo.findOne({
        where: { id: savedOrder.id },
        relations: ['customer', 'items', 'items.product', 'items.variant'],
      });
    });
  }

  async findAll(id: string) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.orderRepository.find({
      where: { store: { id } },
      relations: ['customer', 'items', 'items.product', 'items.variant'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['customer', 'store', 'items', 'items.product', 'items.variant'],
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async findByCode(code: string) {
    const order = await this.orderRepository.findOne({
      where: { code },
      relations: ['customer', 'store', 'items', 'items.product', 'items.variant'],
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

      const nextStatus = updateOrderDto.status ?? order.status;
      const wasDelivered = order.status === OrderStatus.DELIVERED;
      const willBeDelivered = nextStatus === OrderStatus.DELIVERED;
      const willBeCancelled = nextStatus === OrderStatus.CANCELLED;

      if (!wasDelivered && willBeDelivered) {
        await this.adjustStock(order.items, 'decrease', manager);
      }

      if (wasDelivered && willBeCancelled) {
        await this.adjustStock(order.items, 'increase', manager);
      }

      order.status = nextStatus;
      order.channel = updateOrderDto.channel ?? order.channel;
      order.discount = Number((updateOrderDto.discount ?? order.discount ?? 0));
      order.total = Number(Math.max(Number(order.subtotal) - Number(order.discount), 0));
      order.updatedAt = new Date();

      await orderRepo.save(order);

      return orderRepo.findOne({
        where: { id: order.id },
        relations: ['customer', 'store', 'items', 'items.product', 'items.variant'],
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

    if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.CANCELLED) {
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
          const unitPrice = Number((variant ? variant.price : product.price));
          const total = Number((unitPrice * quantity).toFixed(2));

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

          const unitPrice = Number((variant ? variant.price : product.price));
          const total = Number((unitPrice * payload.quantity).toFixed(2));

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
        relations: ['customer', 'store', 'items', 'items.product', 'items.variant'],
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

      if (order.status === OrderStatus.DELIVERED) {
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
      order.items.reduce((acc, item) => acc + Number(item.total), 0).toFixed(2),
    );

    order.subtotal = subtotal;
    order.total = Number(Math.max(subtotal - Number(order.discount ?? 0), 0).toFixed(2));
    order.updatedAt = new Date();

    await orderRepo.save(order);
  }

  private async requireProductFromStore(productId: string, storeId: string, manager: EntityManager) {
    const product = await manager.getRepository(Product).findOne({
      where: { id: productId },
      relations: ['store'],
    });

    if (!product || product.store.id !== storeId) {
      throw new NotFoundException(`Product not found: ${productId}`);
    }

    return product;
  }

  private async requireVariantFromProduct(variantId: string, productId: string, manager: EntityManager) {
    const variant = await manager.getRepository(ProductVariant).findOne({
      where: { id: variantId },
      relations: ['product'],
    });

    if (!variant || variant.product.id !== productId) {
      throw new NotFoundException(`Variant not found for product: ${variantId}`);
    }

    return variant;
  }
}

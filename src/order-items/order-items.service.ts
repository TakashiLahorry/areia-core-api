import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { OrderItem } from './entities/order-item.entity';
import { Repository } from 'typeorm';
import { Order } from '@/orders/entities/order.entity';

@Injectable()
export class OrderItemsService {
  constructor(
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,

    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
  ) { }

  async findAll(id: string) {
    const order = await this.orderRepository.findOne({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.orderItemRepository.find({
      where: { order: { id } },
      relations: ['product', 'variant'],
      order: { createdAt: 'ASC' },
    });
  }

  async findOne(id: string) {
    const item = await this.orderItemRepository.findOne({
      where: { id },
      relations: ['order', 'product', 'variant'],
    });
    if (!item) {
      throw new NotFoundException('Order item not found');
    }

    return item;
  }
}

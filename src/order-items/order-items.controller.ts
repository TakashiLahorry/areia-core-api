import { Controller, Get, Param, HttpStatus } from '@nestjs/common';
import { OrderItemsService } from './order-items.service';

@Controller('order-items')
export class OrderItemsController {
  constructor(private readonly orderItemsService: OrderItemsService) { }

  @Get('all/:id')
  async findAll(@Param('id') id: string) {
    const orderItems = await this.orderItemsService.findAll(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Order items retrieved successfully',
      data: orderItems,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const orderItem = await this.orderItemsService.findOne(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Order item retrieved successfully',
      data: orderItem,
    };
  }
}

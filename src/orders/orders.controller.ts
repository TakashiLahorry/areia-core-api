import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus, Query, Req } from '@nestjs/common';
import { AuthUserPayload } from '@/users/users.service';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ManageOrderItemsDto } from './dto/manage-order-items.dto';
import { Public } from '@/auth/decorators/public.decorator';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) { }

  @Public()
  @Post(':id')
  async create(
    @Param('id') id: string,
    @Body() createOrderDto: CreateOrderDto,
    @Req() req: { user?: AuthUserPayload },
  ) {
    const order = await this.ordersService.create(id, createOrderDto, req.user ?? null);

    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'Order created successfully',
      data: order,
    };
  }

  @Get('all/:id')
  async findAll(
    @Param('id') id: string,
    @Query('sellerId') sellerId?: string,
  ) {
    const orders = await this.ordersService.findAll(id, {
      sellerId: sellerId?.trim() || undefined,
    });

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Orders retrieved successfully',
      data: orders,
    };
  }

  @Public()
  @Get('check/:code')
  async findByCode(@Param('code') code: string) {
    const order = await this.ordersService.findByCode(code);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Order retrieved successfully',
      data: order,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const order = await this.ordersService.findOne(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Order retrieved successfully',
      data: order,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateOrderDto: UpdateOrderDto) {
    const order = await this.ordersService.update(id, updateOrderDto);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Order updated successfully',
      data: order,
    };
  }

  @Patch(':id/items')
  async manageItems(@Param('id') id: string, @Body() manageOrderItemsDto: ManageOrderItemsDto) {
    const order = await this.ordersService.manageItems(id, manageOrderItemsDto);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Order items updated successfully',
      data: order,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.ordersService.remove(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Order deleted successfully',
    };
  }
}

import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { PaymentInfosService } from './payment-infos.service';
import { CreatePaymentInfoDto } from './dto/create-payment-info.dto';
import { UpdatePaymentInfoDto } from './dto/update-payment-info.dto';

@Controller('payment-infos')
export class PaymentInfosController {
  constructor(private readonly paymentInfosService: PaymentInfosService) { }

  @Post(':id')
  async create(@Param('id') id: string, @Body() createPaymentInfoDto: CreatePaymentInfoDto) {
    const paymentInfo = await this.paymentInfosService.create(id, createPaymentInfoDto);

    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'Payment info created successfully',
      data: paymentInfo,
    };
  }

  @Get('all/:id')
  async findAll(@Param('id') id: string) {
    const paymentInfos = await this.paymentInfosService.findAll(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Payment infos retrieved successfully',
      data: paymentInfos,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const paymentInfo = await this.paymentInfosService.findOne(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Payment info retrieved successfully',
      data: paymentInfo,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updatePaymentInfoDto: UpdatePaymentInfoDto) {
    const paymentInfo = await this.paymentInfosService.update(id, updatePaymentInfoDto);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Payment info updated successfully',
      data: paymentInfo,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.paymentInfosService.remove(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Payment info deleted successfully',
    };
  }
}

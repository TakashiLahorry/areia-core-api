import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus, Query, Req } from '@nestjs/common';
import { AuthUserPayload } from '@/users/users.service';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) { }

  @Post(':id')
  async create(
    @Param('id') id: string,
    @Body() createPaymentDto: CreatePaymentDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const payment = await this.paymentsService.create(id, createPaymentDto, req.user);

    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'Payment created successfully',
      data: payment,
    };
  }

  @Post('installments/:id/receive')
  async receiveInstallment(
    @Param('id') id: string,
    @Body() createPaymentDto: CreatePaymentDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const payment = await this.paymentsService.receiveInstallment(
      id,
      createPaymentDto,
      req.user,
    );

    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'Installment received successfully',
      data: payment,
    };
  }

  @Get('all/:id')
  async findAll(
    @Param('id') id: string,
    @Query('receivedById') receivedById?: string,
  ) {
    const payments = await this.paymentsService.findAll(id, {
      receivedById: receivedById?.trim() || undefined,
    });

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Payments retrieved successfully',
      data: payments,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const payment = await this.paymentsService.findOne(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Payment retrieved successfully',
      data: payment,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updatePaymentDto: UpdatePaymentDto) {
    const payment = await this.paymentsService.update(id, updatePaymentDto);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Payment updated successfully',
      data: payment,
    };
  }

  @Post(':id/pix/cancel')
  async cancelPix(@Param('id') id: string) {
    const payment = await this.paymentsService.cancelPixPayment(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'PIX payment cancelled successfully',
      data: payment,
    };
  }

  @Post(':id/pix/regenerate')
  async regeneratePix(@Param('id') id: string) {
    const payment = await this.paymentsService.regeneratePixPayment(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'PIX payment regenerated successfully',
      data: payment,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.paymentsService.remove(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Payment deleted successfully',
    };
  }
}

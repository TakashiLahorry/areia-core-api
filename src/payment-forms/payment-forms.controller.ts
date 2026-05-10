import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { PaymentFormsService } from './payment-forms.service';
import { CreatePaymentFormDto } from './dto/create-payment-form.dto';
import { UpdatePaymentFormDto } from './dto/update-payment-form.dto';
import { Public } from '@/auth/decorators/public.decorator';

@Controller('payment-forms')
export class PaymentFormsController {
  constructor(private readonly paymentFormsService: PaymentFormsService) { }

  @Post(":id")
  async create(@Param("id") id: string, @Body() createPaymentFormDto: CreatePaymentFormDto) {
    const paymentForm = await this.paymentFormsService.create(id, createPaymentFormDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Payment form created successfully",
      data: paymentForm,
    };
  }

  @Public()
  @Get("all/:id")
  async findAll(@Param('id') id: string) {
    const paymentForms = await this.paymentFormsService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Payment forms retrieved successfully",
      data: paymentForms,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const paymentForm = await this.paymentFormsService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Payment form retrieved successfully",
      data: paymentForm,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updatePaymentFormDto: UpdatePaymentFormDto) {
    const paymentForm = await this.paymentFormsService.update(id, updatePaymentFormDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Payment form updated successfully",
      data: paymentForm,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.paymentFormsService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Payment form deleted successfully",
    };
  }
}

import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { PaymentPlansService } from './payment_plans.service';
import { CreatePaymentPlanDto } from './dto/create-payment_plan.dto';
import { UpdatePaymentPlanDto } from './dto/update-payment_plan.dto';

@Controller('payment-plans')
export class PaymentPlansController {
  constructor(private readonly paymentPlansService: PaymentPlansService) { }

  @Post(":id")
  async create(@Param("id") id: string, @Body() createPaymentPlanDto: CreatePaymentPlanDto) {
    const paymentPlan = await this.paymentPlansService.create(id, createPaymentPlanDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Payment plan created successfully",
      data: paymentPlan,
    };
  }

  @Get("all/:id")
  async findAll(@Param('id') id: string) {
    const paymentPlans = await this.paymentPlansService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Payment plans retrieved successfully",
      data: paymentPlans,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const paymentPlan = await this.paymentPlansService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Payment plan retrieved successfully",
      data: paymentPlan,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updatePaymentPlanDto: UpdatePaymentPlanDto) {
    const paymentPlan = await this.paymentPlansService.update(id, updatePaymentPlanDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Payment plan updated successfully",
      data: paymentPlan,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.paymentPlansService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Payment plan deleted successfully",
    };
  }
}

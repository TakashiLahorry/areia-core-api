import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Public } from '@/auth/decorators/public.decorator';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) { }

  @Public()
  @Post(":id")
  async create(@Param('id') id: string, @Body() createCustomerDto: CreateCustomerDto) {
    const customer = await this.customersService.create(id, createCustomerDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Customer created successfully",
      data: customer,
    };
  }

  @Get("all/:id")
  async findAll(@Param('id') id: string) {
    const customers = await this.customersService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Customers retrieved successfully",
      data: customers,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const customer = await this.customersService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Customer retrieved successfully",
      data: customer,
    };
  }

  @Public()
  @Get('validate/:phone')
  async findByPhone(@Param('phone') phone: string) {
    const customer = await this.customersService.findByPhone(phone);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: customer ? "Customer retrieved successfully" : "Customer not found",
      data: customer,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.customersService.update(id, updateCustomerDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Customer updated successfully",
      data: customer,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.customersService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Customer deleted successfully",
    };
  }
}

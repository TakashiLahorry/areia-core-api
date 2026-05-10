import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Public } from '@/auth/decorators/public.decorator';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) { }

  @Post(":id")
  async create(@Param('id') id: string, @Body() createProductDto: CreateProductDto) {
    const product = await this.productsService.create(id, createProductDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Product created successfully",
      data: product,
    };
  }

  @Post("many/:id")
  async createMany(@Param('id') id: string, @Body() dtos: CreateProductDto[]) {
    const result = await this.productsService.createMany(id, dtos);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Products processed successfully",
      data: result,
    };
  }

  @Public()
  @Get("all/:id")
  async findAll(@Param('id') id: string) {
    const products = await this.productsService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Products retrieved successfully",
      data: products,
    };
  }

  @Public()
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const product = await this.productsService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Product retrieved successfully",
      data: product,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateProductDto: UpdateProductDto) {
    const product = await this.productsService.update(id, updateProductDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Product updated successfully",
      data: product,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.productsService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Product deleted successfully",
    };
  }
}

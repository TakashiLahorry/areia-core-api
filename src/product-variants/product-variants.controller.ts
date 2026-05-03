import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { ProductVariantsService } from './product-variants.service';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';

@Controller('product-variants')
export class ProductVariantsController {
  constructor(private readonly productVariantsService: ProductVariantsService) { }

  @Post(":id")
  async create(@Param('id') id: string, @Body() createProductVariantDto: CreateProductVariantDto) {
    const variant = await this.productVariantsService.create(id, createProductVariantDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Product variant created successfully",
      data: variant,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const variant = await this.productVariantsService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Product variant retrieved successfully",
      data: variant,
    };
  }

  @Get("all/:id")
  async findAll(@Param('id') id: string) {
    const variants = await this.productVariantsService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Product variants retrieved successfully",
      data: variants,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateProductVariantDto: UpdateProductVariantDto) {
    const variant = await this.productVariantsService.update(id, updateProductVariantDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Product variant updated successfully",
      data: variant,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.productVariantsService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Product variant deleted successfully",
    };
  }
}

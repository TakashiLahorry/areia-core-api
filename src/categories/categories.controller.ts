import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Public } from '@/auth/decorators/public.decorator';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) { }

  @Post(":id")
  async create(@Param("id") id: string, @Body() createCategoryDto: CreateCategoryDto) {
    const category = await this.categoriesService.create(id, createCategoryDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Category created successfully",
      data: category,
    };
  }

  @Public()
  @Get("all/:id")
  async findAll(@Param('id') id: string) {
    const categories = await this.categoriesService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Categories retrieved successfully",
      data: categories,
    };
  }

  @Public()
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const category = await this.categoriesService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Category retrieved successfully",
      data: category,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateCategoryDto: UpdateCategoryDto) {
    const category = await this.categoriesService.update(id, updateCategoryDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Category updated successfully",
      data: category,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.categoriesService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Category deleted successfully",
    };
  }
}

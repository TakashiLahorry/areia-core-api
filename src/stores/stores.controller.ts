import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { StoresService } from './stores.service';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { Public } from '@/auth/decorators/public.decorator';

@Controller('stores')
export class StoresController {
  constructor(private readonly storesService: StoresService) { }

  @Post(':id')
  async create(
    @Param(':id') id: string,
    @Body() createStoreDto: CreateStoreDto
  ) {
    const store = await this.storesService.create(id, createStoreDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.CREATED,
      message: "Store created successfully",
      data: store,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const store = await this.storesService.findOne(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Store retrieved successfully",
      data: store,
    };
  }

  @Public()
  @Get('/slug/:slug')
  async findBySlug(@Param('slug') slug: string) {
    const store = await this.storesService.findBySlug(slug);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Store retrieved successfully",
      data: store,
    };
  }


  @Get('/all/:id')
  async findAll(@Param('id') id: string,) {
    const stores = await this.storesService.findAll(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Stores retrieved successfully",
      data: stores,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateStoreDto: UpdateStoreDto) {
    const updatedStore = await this.storesService.update(id, updateStoreDto);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Store updated successfully",
      data: updatedStore,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.storesService.remove(id);

    return {
      status: "SUCCESS",
      code: HttpStatus.OK,
      message: "Store deleted successfully",
    };
  }
}

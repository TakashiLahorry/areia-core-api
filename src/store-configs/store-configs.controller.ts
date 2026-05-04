import { Controller, Get, Post, Body, Patch, Param, Delete, HttpStatus } from '@nestjs/common';
import { StoreConfigsService } from './store-configs.service';
import { CreateStoreConfigDto } from './dto/create-store-config.dto';
import { UpdateStoreConfigDto } from './dto/update-store-config.dto';

@Controller('store-configs')
export class StoreConfigsController {
  constructor(private readonly storeConfigsService: StoreConfigsService) { }

  @Post(':id')
  async create(@Param('id') id: string, @Body() createStoreConfigDto: CreateStoreConfigDto) {
    const storeConfig = await this.storeConfigsService.create(id, createStoreConfigDto);

    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'Store config created successfully',
      data: storeConfig,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const storeConfig = await this.storeConfigsService.findOne(id);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Store config retrieved successfully',
      data: storeConfig,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateStoreConfigDto: UpdateStoreConfigDto) {
    const storeConfig = await this.storeConfigsService.update(id, updateStoreConfigDto);

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Store config updated successfully',
      data: storeConfig,
    };
  }
}

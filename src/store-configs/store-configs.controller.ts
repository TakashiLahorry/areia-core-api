import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { StoreConfigsService } from './store-configs.service';
import { CreateStoreConfigDto } from './dto/create-store-config.dto';
import { UpdateStoreConfigDto } from './dto/update-store-config.dto';

@Controller('store-configs')
export class StoreConfigsController {
  constructor(private readonly storeConfigsService: StoreConfigsService) { }

  @Post()
  create(@Body() createStoreConfigDto: CreateStoreConfigDto) {
    return this.storeConfigsService.create(createStoreConfigDto);
  }

  @Get()
  findAll() {
    return this.storeConfigsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.storeConfigsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateStoreConfigDto: UpdateStoreConfigDto) {
    return this.storeConfigsService.update(+id, updateStoreConfigDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.storeConfigsService.remove(+id);
  }
}

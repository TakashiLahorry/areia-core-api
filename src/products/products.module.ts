import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { Store } from '@/stores/entities/store.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';
import { Category } from '@/categories/entities/category.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Store, Category, ProductVariant])
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule { }

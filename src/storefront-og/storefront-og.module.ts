import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '@/products/entities/product.entity';
import { Store } from '@/stores/entities/store.entity';
import { StorefrontOgController } from './storefront-og.controller';
import { StorefrontOgService } from './storefront-og.service';

@Module({
  imports: [TypeOrmModule.forFeature([Product, Store])],
  controllers: [StorefrontOgController],
  providers: [StorefrontOgService],
})
export class StorefrontOgModule {}

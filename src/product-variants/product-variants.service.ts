import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { ProductVariant } from './entities/product-variant.entity';
import { Repository } from 'typeorm';
import { Product } from '@/products/entities/product.entity';

@Injectable()
export class ProductVariantsService {
  constructor(
    @InjectRepository(ProductVariant)
    private readonly productVariantRepository: Repository<ProductVariant>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) { }

  async create(id: string, createProductVariantDto: CreateProductVariantDto) {
    const product = await this.productRepository.findOne({ where: { id } });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    if (!createProductVariantDto.price) {
      createProductVariantDto.price = product.price;
    }


    if (createProductVariantDto.stock && createProductVariantDto.stock > 0) {
      if (product.stock && product.stock > 0) {
        product.stock = product.stock - createProductVariantDto.stock;
        await this.productRepository.save(product);
      }
    }

    const productVariant = this.productVariantRepository.create({
      ...createProductVariantDto,
      product,
    });

    return this.productVariantRepository.save(productVariant);
  }

  async findOne(id: string) {
    const variant = await this.productVariantRepository.findOne({ where: { id } });
    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    return variant;
  }

  async findAll(id: string) {
    const product = await this.productRepository.findOne({ where: { id } });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.productVariantRepository.find({ where: { product: { id } } });
  }

  async update(id: string, updateProductVariantDto: UpdateProductVariantDto) {
    const variant = await this.productVariantRepository.findOne({ where: { id }, relations: ['product'] });
    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    if (!updateProductVariantDto.stock || updateProductVariantDto.stock <= 0) {
      if (variant.product) {
        variant.product.stock = variant.product.stock + variant.stock;
        updateProductVariantDto.stock = updateProductVariantDto.stock || 0;
        await this.productRepository.save(variant.product);
      }
    }

    const updatedProductVariant = this.productVariantRepository.merge(variant,
      {
        ...updateProductVariantDto,
        product: variant.product,
        updatedAt: new Date(),
      }
    );

    return this.productVariantRepository.save(updatedProductVariant);
  }

  async remove(id: string) {
    const variant = await this.productVariantRepository.findOne({ where: { id } });
    if (!variant) {
      throw new NotFoundException('Product variant not found');
    }

    return this.productVariantRepository.remove(variant);
  }
}

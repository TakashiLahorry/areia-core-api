import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductVariantDto } from './dto/create-product-variant.dto';
import { UpdateProductVariantDto } from './dto/update-product-variant.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { ProductVariant } from './entities/product-variant.entity';
import { Repository } from 'typeorm';
import { Product } from '@/products/entities/product.entity';
import { generateUniqueBarCode } from '@/util/base.util';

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

    // Gerar barCode automaticamente se não fornecido
    if (!createProductVariantDto.barCode) {
      createProductVariantDto.barCode = await generateUniqueBarCode(
        this.productRepository,
        this.productVariantRepository
      );
    }

    if (
      createProductVariantDto.stock !== undefined &&
      createProductVariantDto.stock > 0
    ) {
      if (product.stock < createProductVariantDto.stock) {
        throw new Error('Estoque insuficiente');
      }

      product.stock -= createProductVariantDto.stock;
      await this.productRepository.save(product);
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

    // Gerar barCode se a variante não tiver e não for fornecido no update
    if (!variant.barCode && !updateProductVariantDto.barCode) {
      updateProductVariantDto.barCode = await generateUniqueBarCode(
        this.productRepository,
        this.productVariantRepository
      );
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
    return this.productRepository.manager.transaction(async (manager) => {
      const variant = await manager.findOne(ProductVariant, {
        where: { id },
        relations: ['product'],
      });

      if (!variant) {
        throw new NotFoundException('Product variant not found');
      }

      if (variant.product && variant.stock > 0) {
        variant.product.stock += variant.stock;
        await manager.save(variant.product);
      }

      await manager.remove(variant);

      return { message: 'Variant removed successfully' };
    });
  }
}

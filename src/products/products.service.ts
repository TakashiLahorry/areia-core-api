import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { Repository } from 'typeorm';
import { Store } from '@/stores/entities/store.entity';
import { Category } from '@/categories/entities/category.entity';
import { generateUniqueBarCode } from '@/util/base.util';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) { }

  async create(id: string, createProductDto: CreateProductDto) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const category = await this.categoryRepository.findOne({ where: { id: createProductDto.category } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Gerar barCode automaticamente se não fornecido
    if (!createProductDto.barCode) {
      createProductDto.barCode = await generateUniqueBarCode(this.productRepository);
    }

    const product = this.productRepository.create({
      ...createProductDto,
      store,
      category,
    });

    return this.productRepository.save(product);
  }

  async findOne(id: string) {
    const product = await this.productRepository.findOne({ where: { id }, relations: ["variants"] });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async findAll(id: string) {
    const store = await this.storeRepository.findOne({ where: { id } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.productRepository.find({ where: { store: { id } }, relations: ["category", "variants", "store"] });
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const category = await this.categoryRepository.findOne({ where: { id: updateProductDto.category } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Gerar barCode se o produto não tiver e não for fornecido no update
    if (!product.barCode && !updateProductDto.barCode) {
      updateProductDto.barCode = await generateUniqueBarCode(this.productRepository);
    }

    const updatedProduct = this.productRepository.merge(product,
      {
        ...updateProductDto,
        store: product.store,
        category: product.category || category,
        updatedAt: new Date(),
      }
    );
    return this.productRepository.save(updatedProduct);
  }

  async remove(id: string) {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.productRepository.remove(product);
  }
}

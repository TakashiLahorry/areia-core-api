import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Product } from './entities/product.entity';
import { In, Repository } from 'typeorm';
import { Store } from '@/stores/entities/store.entity';
import { Category } from '@/categories/entities/category.entity';
import { generateUniqueBarCode } from '@/util/base.util';
import { createHash } from 'crypto';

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

  private normalizeText(value?: string | null): string | null {
    if (!value) return null;
    const normalized = value.trim().replace(/\s+/g, ' ').toUpperCase();
    return normalized.length ? normalized : null;
  }

  private normalizeDigits(value?: string | null): string | null {
    if (!value) return null;
    const normalized = value.replace(/\D/g, '');
    return normalized.length ? normalized : null;
  }

  private normalizeEan(value?: string | null): string | null {
    if (!value) return null;
    const textValue = value.trim().toUpperCase();
    if (!textValue || textValue === 'SEM GTIN' || textValue === '0') {
      return null;
    }

    const digits = this.normalizeDigits(textValue);
    if (!digits || digits.length < 8 || digits.length > 14) {
      return null;
    }

    return digits;
  }

  private buildFiscalFingerprint(input: {
    ean: string | null;
    supplierTaxId: string | null;
    supplierProductCode: string | null;
    ncm: string | null;
    normalizedName: string | null;
    commercialUnit: string | null;
  }): string | null {
    let source: string | null = null;

    if (input.ean) {
      source = `EAN|${input.ean}`;
    } else if (input.supplierTaxId && input.supplierProductCode) {
      source = `SUPPLIER|${input.supplierTaxId}|${input.supplierProductCode}`;
    } else if (input.ncm && input.normalizedName && input.commercialUnit) {
      source = `FALLBACK|${input.ncm}|${input.normalizedName}|${input.commercialUnit}`;
    }

    if (!source) {
      return null;
    }

    return createHash('sha256').update(source).digest('hex');
  }

  private getBatchDedupKey(input: {
    ean: string | null;
    supplierTaxId: string | null;
    supplierProductCode: string | null;
    ncm: string | null;
    normalizedName: string | null;
    commercialUnit: string | null;
  }): string | null {
    if (input.ean) return `EAN:${input.ean}`;
    if (input.supplierTaxId && input.supplierProductCode) {
      return `SUPPLIER:${input.supplierTaxId}:${input.supplierProductCode}`;
    }
    if (input.ncm && input.normalizedName && input.commercialUnit) {
      return `FALLBACK:${input.ncm}:${input.normalizedName}:${input.commercialUnit}`;
    }
    return null;
  }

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

  async createMany(id: string, dtos: CreateProductDto[]) {
    const store = await this.storeRepository.findOne({ where: { id: id } });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.productRepository.manager.transaction(async manager => {
      const productRepo = manager.getRepository(Product);
      const categoryRepo = manager.getRepository(Category);

      const defaultCategory = await this.getOrCreateDefaultCategory(categoryRepo, store);
      const usedBarcodes = new Set<string>();
      const usedDedupKeys = new Set<string>();
      const batchErrors: string[] = [];

      const prepared = dtos.map(dto => {
        const normalizedName = this.normalizeText(dto.name);
        const supplierTaxId = this.normalizeDigits(dto.supplierTaxId);
        const supplierProductCode = this.normalizeText(dto.supplierProductCode);
        const ncm = this.normalizeDigits(dto.ncm);
        const commercialUnit = this.normalizeText(dto.commercialUnit);
        const ean = this.normalizeEan(dto.ean || dto.barCode);

        const dedupInput = {
          ean,
          supplierTaxId,
          supplierProductCode,
          ncm,
          normalizedName,
          commercialUnit,
        };

        return {
          dto,
          normalizedName,
          supplierTaxId,
          supplierProductCode,
          ncm,
          commercialUnit,
          ean,
          fiscalFingerprint: this.buildFiscalFingerprint(dedupInput),
          dedupKey: this.getBatchDedupKey(dedupInput),
        };
      });

      const eans = [...new Set(prepared.map(item => item.ean).filter(Boolean))] as string[];
      const supplierTaxIds = [...new Set(prepared.map(item => item.supplierTaxId).filter(Boolean))] as string[];
      const supplierCodes = [...new Set(prepared.map(item => item.supplierProductCode).filter(Boolean))] as string[];
      const fingerprints = [...new Set(prepared.map(item => item.fiscalFingerprint).filter(Boolean))] as string[];
      const barcodes = [...new Set(prepared.map(item => item.dto.barCode).filter(Boolean))] as string[];

      const existingByEan = new Map<string, Product>();
      const existingBySupplier = new Map<string, Product>();
      const existingByFingerprint = new Map<string, Product>();
      const existingByBarcode = new Map<string, Product>();

      if (eans.length) {
        const matches = await productRepo.find({
          where: { store: { id: store.id } as any, ean: In(eans) },
          relations: ['category', 'store'],
        });
        matches.forEach(product => {
          if (product.ean) existingByEan.set(product.ean, product);
        });
      }

      if (supplierTaxIds.length && supplierCodes.length) {
        const matches = await productRepo.find({
          where: {
            store: { id: store.id } as any,
            supplierTaxId: In(supplierTaxIds),
            supplierProductCode: In(supplierCodes),
          },
          relations: ['category', 'store'],
        });
        matches.forEach(product => {
          if (product.supplierTaxId && product.supplierProductCode) {
            existingBySupplier.set(`${product.supplierTaxId}:${product.supplierProductCode}`, product);
          }
        });
      }

      if (fingerprints.length) {
        const matches = await productRepo.find({
          where: { store: { id: store.id } as any, fiscalFingerprint: In(fingerprints) },
          relations: ['category', 'store'],
        });
        matches.forEach(product => {
          if (product.fiscalFingerprint) existingByFingerprint.set(product.fiscalFingerprint, product);
        });
      }

      if (barcodes.length) {
        const matches = await productRepo.find({
          where: { barCode: In(barcodes) },
          relations: ['category', 'store'],
        });
        matches.forEach(product => {
          if (product.barCode) existingByBarcode.set(product.barCode, product);
        });
      }

      const toCreate: Product[] = [];
      const toUpdate: Product[] = [];

      for (const item of prepared) {
        if (item.dedupKey && usedDedupKeys.has(item.dedupKey)) {
          batchErrors.push(`Duplicate product in batch by fiscal key: ${item.dedupKey}`);
          continue;
        }

        let existing: Product | undefined;

        if (item.ean) {
          existing = existingByEan.get(item.ean);
        }

        if (!existing && item.supplierTaxId && item.supplierProductCode) {
          existing = existingBySupplier.get(`${item.supplierTaxId}:${item.supplierProductCode}`);
        }

        if (!existing && item.fiscalFingerprint) {
          existing = existingByFingerprint.get(item.fiscalFingerprint);
        }

        if (!existing && item.dto.barCode) {
          existing = existingByBarcode.get(item.dto.barCode);
        }

        if (item.dedupKey) {
          usedDedupKeys.add(item.dedupKey);
        }

        if (existing) {
          if (item.dto.name?.trim()) {
            existing.name = item.dto.name.trim();
          }
          if (item.dto.description?.trim()) {
            existing.description = item.dto.description.trim();
          }

          existing.price = item.dto.price;
          if (typeof item.dto.stock === 'number') {
            existing.stock = item.dto.stock;
          }
          if (typeof item.dto.minimumStock === 'number') {
            existing.minimumStock = item.dto.minimumStock;
          }
          if (typeof item.dto.active === 'boolean') {
            existing.active = item.dto.active;
          }
          if (item.dto.imageUrl !== undefined) {
            existing.imageUrl = item.dto.imageUrl;
          }
          if (item.dto.imagePublicId !== undefined) {
            existing.imagePublicId = item.dto.imagePublicId;
          }
          if (item.dto.images !== undefined) {
            existing.images = item.dto.images;
          }

          existing.ean = existing.ean || item.ean;
          existing.supplierTaxId = existing.supplierTaxId || item.supplierTaxId;
          existing.supplierProductCode = existing.supplierProductCode || item.supplierProductCode;
          existing.ncm = existing.ncm || item.ncm;
          existing.commercialUnit = existing.commercialUnit || item.commercialUnit;
          existing.normalizedName = item.normalizedName || existing.normalizedName;
          existing.fiscalFingerprint = item.fiscalFingerprint || existing.fiscalFingerprint;

          if (item.dto.barCode) {
            existing.barCode = item.dto.barCode;
          } else if (!existing.barCode) {
            existing.barCode = await generateUniqueBarCode(productRepo);
          }

          existing.updatedAt = new Date();
          toUpdate.push(existing);
          continue;
        }

        let barCode = item.dto.barCode;
        if (!barCode) {
          barCode = await generateUniqueBarCode(productRepo);
        }

        if (usedBarcodes.has(barCode)) {
          batchErrors.push(`Duplicate barcode in batch: ${barCode}`);
          continue;
        }

        usedBarcodes.add(barCode);

        toCreate.push(
          productRepo.create({
            name: item.dto.name,
            description: item.dto.description,
            barCode,
            price: item.dto.price,
            stock: item.dto.stock,
            minimumStock: item.dto.minimumStock,
            active: item.dto.active,
            imageUrl: item.dto.imageUrl,
            imagePublicId: item.dto.imagePublicId,
            images: item.dto.images,
            ean: item.ean,
            supplierTaxId: item.supplierTaxId,
            supplierProductCode: item.supplierProductCode,
            ncm: item.ncm,
            commercialUnit: item.commercialUnit,
            normalizedName: item.normalizedName,
            fiscalFingerprint: item.fiscalFingerprint,
            store,
            category: defaultCategory,
          }),
        );
      }

      const savedCreated: Product[] = [];
      const savedUpdated: Product[] = [];

      if (toCreate.length) {
        try {
          savedCreated.push(...await productRepo.save(toCreate));
        } catch (error: any) {
          if (error?.code !== '23505') throw error;
          batchErrors.push('Unique constraint conflict while creating products; some rows may have been imported concurrently.');
        }
      }

      if (toUpdate.length) {
        try {
          savedUpdated.push(...await productRepo.save(toUpdate));
        } catch (error: any) {
          if (error?.code !== '23505') throw error;
          batchErrors.push('Unique constraint conflict while updating products; data was reprocessed concurrently.');
        }
      }

      return {
        created: savedCreated.length,
        updated: savedUpdated.length,
        skipped: batchErrors.length,
        errors: batchErrors,
        data: {
          created: savedCreated,
          updated: savedUpdated,
        },
      };
    });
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

    return this.productRepository.find({ where: { store: { id } as any }, relations: ["category", "variants", "store"] });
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

  async getOrCreateDefaultCategory(categoryRepo: Repository<Category>, store: Store) {
    let category = await categoryRepo.findOne({
      where: {
        name: 'Sem categoria',
        store: { id: store.id },
      },
    });

    if (!category) {
      category = categoryRepo.create({
        name: 'Sem categoria',
        store,
      });

      category = await categoryRepo.save(category);
    }

    return category;
  }
}

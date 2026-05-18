import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '@/categories/entities/category.entity';
import { Product } from '@/products/entities/product.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';
import { Customer } from '@/customers/entities/customer.entity';
import { PaymentForm } from '@/payment-forms/entities/payment-form.entity';
import { PaymentPlan } from '@/payment_plans/entities/payment_plan.entity';
import { Store } from '@/stores/entities/store.entity';
import { StoresService } from '@/stores/stores.service';
import { AuthUserPayload } from '@/users/users.service';
import { isTenantAdminRole } from '@/types/interfaces/panel-permissions';
import { generateUniqueBarCode } from '@/util/base.util';
import type { ReplicationPhase } from './dto/run-replication-phase.dto';
import type { ReplicationPhaseResult } from './store-replication.types';

@Injectable()
export class StoreReplicationService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,

    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,

    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,

    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,

    @InjectRepository(PaymentForm)
    private readonly paymentFormRepository: Repository<PaymentForm>,

    @InjectRepository(PaymentPlan)
    private readonly paymentPlanRepository: Repository<PaymentPlan>,

    private readonly storesService: StoresService,
  ) {}

  async runPhase(
    actor: AuthUserPayload,
    sourceStoreId: string,
    destinationStoreId: string,
    phase: ReplicationPhase,
  ): Promise<ReplicationPhaseResult> {
    const { sourceStore, destinationStore } = await this.validateReplicationPair(
      actor,
      sourceStoreId,
      destinationStoreId,
    );

    switch (phase) {
      case 'categories':
        return this.replicateCategories(sourceStore, destinationStore);
      case 'products':
        return this.replicateProducts(sourceStore, destinationStore);
      case 'customers':
        return this.replicateCustomers(sourceStore, destinationStore);
      case 'paymentForms':
        return this.replicatePaymentForms(sourceStore, destinationStore);
      case 'paymentPlans':
        return this.replicatePaymentPlans(sourceStore, destinationStore);
      default:
        throw new BadRequestException('Invalid replication phase');
    }
  }

  private async validateReplicationPair(
    actor: AuthUserPayload,
    sourceStoreId: string,
    destinationStoreId: string,
  ) {
    if (sourceStoreId === destinationStoreId) {
      throw new BadRequestException('A loja de origem e destino devem ser diferentes.');
    }

    const sourceStore = await this.storesService.requireForAuthenticatedUser(
      sourceStoreId,
      actor,
    );
    const destinationStore = await this.storesService.requireForAuthenticatedUser(
      destinationStoreId,
      actor,
    );

    if (!isTenantAdminRole(actor.role)) {
      throw new ForbiddenException(
        'Somente administradores da conta podem replicar dados entre lojas.',
      );
    }

    if (sourceStore.tenant.id !== destinationStore.tenant.id) {
      throw new BadRequestException('As lojas devem pertencer ao mesmo tenant.');
    }

    const license = sourceStore.tenant?.license;
    if (!license?.features?.multiStore) {
      throw new ForbiddenException(
        'Recurso multi-loja não está habilitado na licença desta conta.',
      );
    }

    return { sourceStore, destinationStore };
  }

  private async replicateCategories(
    sourceStore: Store,
    destinationStore: Store,
  ): Promise<ReplicationPhaseResult> {
    const result = this.emptyResult('categories');
    const sourceCategories = await this.categoryRepository.find({
      where: { store: { id: sourceStore.id } },
      order: { createdAt: 'ASC' },
    });

    const destCategories = await this.categoryRepository.find({
      where: { store: { id: destinationStore.id } },
    });

    const byReplicationKey = new Map<string, Category>();
    const destById = new Map(destCategories.map((cat) => [cat.id, cat]));
    destCategories.forEach((cat) => {
      if (cat.replicatedFromId && cat.replicatedFromStoreId) {
        byReplicationKey.set(
          this.replicationKey(cat.replicatedFromStoreId, cat.replicatedFromId),
          cat,
        );
      }
    });

    for (const source of sourceCategories) {
      const key = this.replicationKey(sourceStore.id, source.id);
      const existing = this.findReplicationMatch(
        source,
        sourceStore.id,
        destinationStore.id,
        byReplicationKey,
        destById,
      );

      if (existing) {
        existing.name = source.name;
        existing.isPromo = source.isPromo;
        existing.promoDiscount = source.promoDiscount;
        existing.replicatedFromId = source.id;
        existing.replicatedFromStoreId = sourceStore.id;
        existing.updatedAt = new Date();
        await this.categoryRepository.save(existing);
        byReplicationKey.set(key, existing);
        result.updated += 1;
        continue;
      }

      const created = this.categoryRepository.create({
        name: source.name,
        isPromo: source.isPromo,
        promoDiscount: source.promoDiscount,
        store: destinationStore,
        replicatedFromId: source.id,
        replicatedFromStoreId: sourceStore.id,
      });
      const saved = await this.categoryRepository.save(created);
      byReplicationKey.set(key, saved);
      result.created += 1;
    }

    return result;
  }

  private async replicateProducts(
    sourceStore: Store,
    destinationStore: Store,
  ): Promise<ReplicationPhaseResult> {
    const result = this.emptyResult('products');

    const destCategories = await this.categoryRepository.find({
      where: { store: { id: destinationStore.id } },
    });
    const sourceProducts = await this.productRepository.find({
      where: { store: { id: sourceStore.id } },
      relations: ['category', 'variants'],
      order: { createdAt: 'ASC' },
    });

    const destProducts = await this.productRepository.find({
      where: { store: { id: destinationStore.id } },
      relations: ['variants'],
    });

    const byReplicationKey = new Map<string, Product>();
    const destProductsById = new Map(destProducts.map((p) => [p.id, p]));
    destProducts.forEach((product) => {
      if (product.replicatedFromId && product.replicatedFromStoreId) {
        byReplicationKey.set(
          this.replicationKey(product.replicatedFromStoreId, product.replicatedFromId),
          product,
        );
      }
    });

    for (const source of sourceProducts) {
      try {
        if (!source.category) {
          result.skipped += 1;
          result.errors.push(`Produto "${source.name}" sem categoria na origem.`);
          continue;
        }

        const destCategory = this.resolveDestinationCategory(
          source.category,
          sourceStore.id,
          destinationStore.id,
          destCategories,
        );
        if (!destCategory) {
          result.skipped += 1;
          result.errors.push(
            `Produto "${source.name}": categoria de origem não replicada. Execute a etapa de categorias primeiro.`,
          );
          continue;
        }

        const replicationKey = this.replicationKey(sourceStore.id, source.id);
        let existing = this.findReplicationMatch(
          source,
          sourceStore.id,
          destinationStore.id,
          byReplicationKey,
          destProductsById,
        );

        if (!existing) {
          const fallback = await this.findProductFallbackMatch(destinationStore.id, source);
          if (fallback) existing = fallback;
        }

        if (existing) {
          await this.applyProductFields(
            existing,
            source,
            destCategory,
            sourceStore.id,
          );
          const saved = await this.productRepository.save(existing);
          await this.syncVariants(saved, source.variants ?? []);
          result.updated += 1;
          byReplicationKey.set(replicationKey, saved);
          destProductsById.set(saved.id, saved);
          continue;
        }

        let barCode = source.barCode;
        if (barCode) {
          const barcodeTaken = await this.productRepository.findOne({
            where: { barCode },
          });
          if (barcodeTaken) {
            barCode = await generateUniqueBarCode(this.productRepository);
          }
        } else {
          barCode = await generateUniqueBarCode(this.productRepository);
        }

        const created = this.productRepository.create({
          name: source.name,
          description: source.description,
          barCode,
          ean: source.ean,
          supplierTaxId: source.supplierTaxId,
          supplierProductCode: source.supplierProductCode,
          ncm: source.ncm,
          commercialUnit: source.commercialUnit,
          normalizedName: source.normalizedName,
          fiscalFingerprint: source.fiscalFingerprint,
          price: source.price,
          stock: source.stock,
          minimumStock: source.minimumStock,
          active: source.active,
          showPriceInCatalog: source.showPriceInCatalog,
          validateStock: source.validateStock,
          imageUrl: source.imageUrl,
          imagePublicId: source.imagePublicId,
          images: source.images,
          store: destinationStore,
          category: destCategory,
          replicatedFromId: source.id,
          replicatedFromStoreId: sourceStore.id,
        });

        const saved = await this.productRepository.save(created);
        await this.syncVariants(saved, source.variants ?? []);
        byReplicationKey.set(replicationKey, saved);
        result.created += 1;
      } catch (error: unknown) {
        result.skipped += 1;
        const message =
          error instanceof Error ? error.message : 'Erro desconhecido ao replicar produto.';
        result.errors.push(`Produto "${source.name}": ${message}`);
      }
    }

    return result;
  }

  private async replicateCustomers(
    sourceStore: Store,
    destinationStore: Store,
  ): Promise<ReplicationPhaseResult> {
    const result = this.emptyResult('customers');

    const sourceCustomers = await this.customerRepository.find({
      where: { store: { id: sourceStore.id }, isSystem: false },
      order: { createdAt: 'ASC' },
    });

    const destCustomers = await this.customerRepository.find({
      where: { store: { id: destinationStore.id } },
    });

    const byReplicationKey = new Map<string, Customer>();
    const destCustomersById = new Map(destCustomers.map((c) => [c.id, c]));
    destCustomers.forEach((customer) => {
      if (customer.replicatedFromId && customer.replicatedFromStoreId) {
        byReplicationKey.set(
          this.replicationKey(customer.replicatedFromStoreId, customer.replicatedFromId),
          customer,
        );
      }
    });

    for (const source of sourceCustomers) {
      try {
        const replicationKey = this.replicationKey(sourceStore.id, source.id);
        let existing = this.findReplicationMatch(
          source,
          sourceStore.id,
          destinationStore.id,
          byReplicationKey,
          destCustomersById,
        );

        if (!existing && source.phone) {
          const byPhone = await this.customerRepository.findOne({
            where: { phone: source.phone },
            relations: ['store'],
          });
          if (byPhone?.store?.id === destinationStore.id) {
            existing = byPhone;
          } else if (byPhone && byPhone.store?.id !== destinationStore.id) {
            result.skipped += 1;
            result.errors.push(
              `Cliente "${source.name}": telefone já cadastrado em outra loja.`,
            );
            continue;
          }
        }

        if (existing) {
          this.applyCustomerFields(existing, source, destinationStore, sourceStore.id);
          await this.customerRepository.save(existing);
          result.updated += 1;
          continue;
        }

        const created = this.customerRepository.create({
          name: source.name,
          email: source.email,
          phone: source.phone,
          phoneIsWhatsapp: source.phoneIsWhatsapp,
          whatsapp: source.whatsapp,
          zipCode: source.zipCode,
          address: source.address,
          neighborhood: source.neighborhood,
          city: source.city,
          state: source.state,
          isActive: source.isActive,
          status: source.status,
          isDefault: false,
          isSystem: false,
          store: destinationStore,
          replicatedFromId: source.id,
          replicatedFromStoreId: sourceStore.id,
        });
        await this.customerRepository.save(created);
        result.created += 1;
      } catch (error: unknown) {
        result.skipped += 1;
        const message =
          error instanceof Error ? error.message : 'Erro desconhecido ao replicar cliente.';
        result.errors.push(`Cliente "${source.name}": ${message}`);
      }
    }

    return result;
  }

  private async replicatePaymentForms(
    sourceStore: Store,
    destinationStore: Store,
  ): Promise<ReplicationPhaseResult> {
    const result = this.emptyResult('paymentForms');
    const sourceForms = await this.paymentFormRepository.find({
      where: { store: { id: sourceStore.id } },
      order: { createdAt: 'ASC' },
    });

    const destForms = await this.paymentFormRepository.find({
      where: { store: { id: destinationStore.id } },
    });

    const byReplicationKey = new Map<string, PaymentForm>();
    const destById = new Map(destForms.map((f) => [f.id, f]));
    destForms.forEach((form) => {
      if (form.replicatedFromId && form.replicatedFromStoreId) {
        byReplicationKey.set(
          this.replicationKey(form.replicatedFromStoreId, form.replicatedFromId),
          form,
        );
      }
    });

    for (const source of sourceForms) {
      const key = this.replicationKey(sourceStore.id, source.id);
      let existing = this.findReplicationMatch(
        source,
        sourceStore.id,
        destinationStore.id,
        byReplicationKey,
        destById,
      );

      if (!existing) {
        existing =
          destForms.find(
            (f) => f.type === source.type && f.name.trim() === source.name.trim(),
          ) ?? undefined;
      }

      if (existing) {
        existing.type = source.type;
        existing.name = source.name;
        existing.showInCheckout = source.showInCheckout;
        existing.isActive = source.isActive;
        existing.replicatedFromId = source.id;
        existing.replicatedFromStoreId = sourceStore.id;
        existing.updatedAt = new Date();
        await this.paymentFormRepository.save(existing);
        byReplicationKey.set(key, existing);
        result.updated += 1;
        continue;
      }

      const created = this.paymentFormRepository.create({
        type: source.type,
        name: source.name,
        showInCheckout: source.showInCheckout,
        isActive: source.isActive,
        store: destinationStore,
        replicatedFromId: source.id,
        replicatedFromStoreId: sourceStore.id,
      });
      const saved = await this.paymentFormRepository.save(created);
      byReplicationKey.set(key, saved);
      result.created += 1;
    }

    return result;
  }

  private async replicatePaymentPlans(
    sourceStore: Store,
    destinationStore: Store,
  ): Promise<ReplicationPhaseResult> {
    const result = this.emptyResult('paymentPlans');
    const sourcePlans = await this.paymentPlanRepository.find({
      where: { store: { id: sourceStore.id } },
      order: { createdAt: 'ASC' },
    });

    const destPlans = await this.paymentPlanRepository.find({
      where: { store: { id: destinationStore.id } },
    });

    const byReplicationKey = new Map<string, PaymentPlan>();
    const destById = new Map(destPlans.map((p) => [p.id, p]));
    destPlans.forEach((plan) => {
      if (plan.replicatedFromId && plan.replicatedFromStoreId) {
        byReplicationKey.set(
          this.replicationKey(plan.replicatedFromStoreId, plan.replicatedFromId),
          plan,
        );
      }
    });

    for (const source of sourcePlans) {
      const key = this.replicationKey(sourceStore.id, source.id);
      let existing = this.findReplicationMatch(
        source,
        sourceStore.id,
        destinationStore.id,
        byReplicationKey,
        destById,
      );

      if (!existing) {
        existing =
          destPlans.find(
            (p) => p.type === source.type && p.name.trim() === source.name.trim(),
          ) ?? undefined;
      }

      if (existing) {
        this.applyPaymentPlanFields(existing, source, destinationStore, sourceStore.id);
        if (source.isDefault) {
          await this.clearDefaultPaymentPlans(destinationStore.id, existing.id);
        }
        existing.isDefault = source.isDefault;
        await this.paymentPlanRepository.save(existing);
        byReplicationKey.set(key, existing);
        result.updated += 1;
        continue;
      }

      const created = this.paymentPlanRepository.create({
        name: source.name,
        type: source.type,
        requiresDownPayment: source.requiresDownPayment,
        downPayment: source.downPayment,
        maximumDiscount: source.maximumDiscount,
        minimumPurchase: source.minimumPurchase,
        installmentInterval: source.installmentInterval,
        generateInstallments: source.generateInstallments,
        printsPaymentBooklet: source.printsPaymentBooklet,
        quantityInstallments: source.quantityInstallments,
        isDefault: false,
        isActive: source.isActive,
        store: destinationStore,
        replicatedFromId: source.id,
        replicatedFromStoreId: sourceStore.id,
      });

      if (source.isDefault) {
        await this.clearDefaultPaymentPlans(destinationStore.id);
        created.isDefault = true;
      }

      const saved = await this.paymentPlanRepository.save(created);
      byReplicationKey.set(key, saved);
      result.created += 1;
    }

    return result;
  }

  private applyPaymentPlanFields(
    target: PaymentPlan,
    source: PaymentPlan,
    destinationStore: Store,
    sourceStoreId: string,
  ) {
    target.name = source.name;
    target.type = source.type;
    target.requiresDownPayment = source.requiresDownPayment;
    target.downPayment = source.downPayment;
    target.maximumDiscount = source.maximumDiscount;
    target.minimumPurchase = source.minimumPurchase;
    target.installmentInterval = source.installmentInterval;
    target.generateInstallments = source.generateInstallments;
    target.printsPaymentBooklet = source.printsPaymentBooklet;
    target.quantityInstallments = source.quantityInstallments;
    target.isActive = source.isActive;
    target.store = destinationStore;
    target.replicatedFromId = source.id;
    target.replicatedFromStoreId = sourceStoreId;
    target.updatedAt = new Date();
  }

  private async clearDefaultPaymentPlans(
    destinationStoreId: string,
    keepDefaultId?: string,
  ) {
    const defaults = await this.paymentPlanRepository.find({
      where: { store: { id: destinationStoreId }, isDefault: true },
    });
    for (const plan of defaults) {
      if (keepDefaultId && plan.id === keepDefaultId) continue;
      plan.isDefault = false;
      await this.paymentPlanRepository.save(plan);
    }
  }

  private async findProductFallbackMatch(
    destinationStoreId: string,
    source: Product,
  ): Promise<Product | null> {
    if (source.ean) {
      const match = await this.productRepository.findOne({
        where: { store: { id: destinationStoreId }, ean: source.ean },
        relations: ['variants'],
      });
      if (match) return match;
    }

    if (source.supplierTaxId && source.supplierProductCode) {
      const match = await this.productRepository.findOne({
        where: {
          store: { id: destinationStoreId },
          supplierTaxId: source.supplierTaxId,
          supplierProductCode: source.supplierProductCode,
        },
        relations: ['variants'],
      });
      if (match) return match;
    }

    if (source.fiscalFingerprint) {
      return this.productRepository.findOne({
        where: {
          store: { id: destinationStoreId },
          fiscalFingerprint: source.fiscalFingerprint,
        },
        relations: ['variants'],
      });
    }

    return null;
  }

  private async applyProductFields(
    target: Product,
    source: Product,
    destCategory: Category,
    sourceStoreId: string,
  ) {
    target.name = source.name;
    target.description = source.description;
    target.ean = source.ean;
    target.supplierTaxId = source.supplierTaxId;
    target.supplierProductCode = source.supplierProductCode;
    target.ncm = source.ncm;
    target.commercialUnit = source.commercialUnit;
    target.normalizedName = source.normalizedName;
    target.fiscalFingerprint = source.fiscalFingerprint;
    target.price = source.price;
    target.stock = source.stock;
    target.minimumStock = source.minimumStock;
    target.active = source.active;
    target.showPriceInCatalog = source.showPriceInCatalog;
    target.validateStock = source.validateStock;
    target.imageUrl = source.imageUrl;
    target.imagePublicId = source.imagePublicId;
    target.images = source.images;
    target.category = destCategory;
    target.replicatedFromId = source.id;
    target.replicatedFromStoreId = sourceStoreId;
    target.updatedAt = new Date();

    if (source.barCode) {
      const conflict = await this.productRepository.findOne({
        where: { barCode: source.barCode },
      });
      if (!conflict || conflict.id === target.id) {
        target.barCode = source.barCode;
      }
    }

    if (!target.barCode) {
      target.barCode = await generateUniqueBarCode(this.productRepository);
    }
  }

  private async syncVariants(targetProduct: Product, sourceVariants: ProductVariant[]) {
    if (!sourceVariants.length) return;

    const existing =
      targetProduct.variants ??
      (await this.variantRepository.find({
        where: { product: { id: targetProduct.id } },
      }));

    const byName = new Map(existing.map((v) => [v.name.trim().toLowerCase(), v]));

    for (const sourceVariant of sourceVariants) {
      const key = sourceVariant.name.trim().toLowerCase();
      const match = byName.get(key);
      if (match) {
        match.price = sourceVariant.price;
        match.stock = sourceVariant.stock;
        match.barCode = sourceVariant.barCode;
        match.imageUrl = sourceVariant.imageUrl;
        match.updatedAt = new Date();
        await this.variantRepository.save(match);
        continue;
      }

      const created = this.variantRepository.create({
        product: targetProduct,
        name: sourceVariant.name,
        price: sourceVariant.price,
        stock: sourceVariant.stock,
        barCode: sourceVariant.barCode,
        imageUrl: sourceVariant.imageUrl,
      });
      const saved = await this.variantRepository.save(created);
      byName.set(key, saved);
    }
  }

  private applyCustomerFields(
    target: Customer,
    source: Customer,
    destinationStore: Store,
    sourceStoreId: string,
  ) {
    target.name = source.name;
    target.email = source.email;
    target.phone = source.phone;
    target.phoneIsWhatsapp = source.phoneIsWhatsapp;
    target.whatsapp = source.whatsapp;
    target.zipCode = source.zipCode;
    target.address = source.address;
    target.neighborhood = source.neighborhood;
    target.city = source.city;
    target.state = source.state;
    target.isActive = source.isActive;
    target.status = source.status;
    target.store = destinationStore;
    target.replicatedFromId = source.id;
    target.replicatedFromStoreId = sourceStoreId;
    target.updatedAt = new Date();
  }

  /**
   * Encontra o registro na loja destino que corresponde ao da origem.
   * 1) Cópia anterior (dest aponta para source.id)
   * 2) Réplica inversa (source aponta de volta para o id original no destino)
   */
  private findReplicationMatch<
    T extends {
      id: string;
      replicatedFromId?: string | null;
      replicatedFromStoreId?: string | null;
    },
  >(
    source: T,
    sourceStoreId: string,
    destinationStoreId: string,
    byReplicationKey: Map<string, T>,
    destById: Map<string, T>,
  ): T | undefined {
    const direct = byReplicationKey.get(this.replicationKey(sourceStoreId, source.id));
    if (direct) return direct;

    if (
      source.replicatedFromId &&
      source.replicatedFromStoreId === destinationStoreId
    ) {
      return destById.get(source.replicatedFromId);
    }

    return undefined;
  }

  /** Resolve a categoria equivalente na loja destino (inclui replicação inversa). */
  private resolveDestinationCategory(
    sourceCategory: Category,
    sourceStoreId: string,
    destinationStoreId: string,
    destCategories: Category[],
  ): Category | null {
    const replicatedCopy = destCategories.find(
      (c) =>
        c.replicatedFromId === sourceCategory.id &&
        c.replicatedFromStoreId === sourceStoreId,
    );
    if (replicatedCopy) return replicatedCopy;

    if (
      sourceCategory.replicatedFromId &&
      sourceCategory.replicatedFromStoreId === destinationStoreId
    ) {
      const original = destCategories.find((c) => c.id === sourceCategory.replicatedFromId);
      if (original) return original;
    }

    return destCategories.find((c) => c.id === sourceCategory.id) ?? null;
  }

  private replicationKey(sourceStoreId: string, sourceEntityId: string): string {
    return `${sourceStoreId}:${sourceEntityId}`;
  }

  private emptyResult(phase: ReplicationPhase): ReplicationPhaseResult {
    return { phase, created: 0, updated: 0, skipped: 0, errors: [] };
  }
}

import { Category } from '@/categories/entities/category.entity';
import { Product } from '@/products/entities/product.entity';

export function categoryPromoPercent(category: Category | null | undefined): number {
  if (!category?.isPromo) return 0;
  const p = Number(category.promoDiscount);
  if (!p || Number.isNaN(p)) return 0;
  return Math.min(100, Math.max(0, p));
}

/** Aplica % da categoria (promo) ao preço unitário quando o produto exibe preço no catálogo. */
export function applyCategoryPromoToUnitPrice(
  unitPrice: number,
  product: Product,
  category?: Category | null,
): number {
  if (product.showPriceInCatalog === false) {
    return unitPrice;
  }
  const cat = category ?? product.category;
  const pct = categoryPromoPercent(cat ?? undefined);
  if (pct <= 0) return unitPrice;
  return Number((unitPrice * (1 - pct / 100)).toFixed(2));
}

import { ConflictException } from '@nestjs/common';
import { Product } from '@/products/entities/product.entity';
import { ProductVariant } from '@/product-variants/entities/product-variant.entity';

/** Default true when column missing (legacy rows). */
export function productValidatesStock(product: Product): boolean {
  return product.validateStock !== false;
}

export function assertSufficientStockForOrder(
  product: Product,
  variant: ProductVariant | null | undefined,
  quantity: number,
): void {
  if (!productValidatesStock(product)) {
    return;
  }
  if (variant) {
    if (variant.stock < quantity) {
      throw new ConflictException(`Insufficient variant stock: ${variant.name}`);
    }
  } else if (product.stock < quantity) {
    throw new ConflictException(`Insufficient product stock: ${product.name}`);
  }
}

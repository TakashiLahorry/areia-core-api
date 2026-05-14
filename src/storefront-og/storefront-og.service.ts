import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '@/products/entities/product.entity';
import { Store } from '@/stores/entities/store.entity';

export type StorefrontOgMetaDto = {
  title: string;
  description: string;
  imageUrl: string | null;
  canonicalUrl: string;
};

@Injectable()
export class StorefrontOgService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Store)
    private readonly storeRepository: Repository<Store>,
    private readonly config: ConfigService,
  ) {}

  private getPublicOrigin(): string {
    const raw = this.config.get<string>('STOREFRONT_PUBLIC_URL')?.trim() || '';
    return raw.replace(/\/$/, '');
  }

  private pickProductImage(product: Product): string | null {
    const fromArray = product.images?.find((u) => u?.trim());
    const raw = (fromArray || product.imageUrl || '').trim();
    return raw.length ? raw : null;
  }

  private toAbsoluteImage(origin: string, raw: string): string | null {
    const t = raw?.trim();
    if (!t) return null;
    if (/^https?:\/\//i.test(t)) return t;
    if (t.startsWith('//')) return `https:${t}`;
    const imgPath = t.startsWith('/') ? t : `/${t}`;
    if (!origin) return imgPath;
    return `${origin}${imgPath}`;
  }

  private plainDescription(text: string | null | undefined, fallback: string, maxLen: number): string {
    const base = (text || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const use = base.length ? base : fallback;
    return use.length > maxLen ? `${use.slice(0, maxLen - 1)}…` : use;
  }

  async getProductOgMeta(storeSlug: string, productId: string): Promise<StorefrontOgMetaDto> {
    const slug = storeSlug?.trim();
    const pid = productId?.trim();
    if (!slug || !pid) {
      throw new NotFoundException('Invalid parameters');
    }

    const store = await this.storeRepository.findOne({ where: { slug } });
    if (!store) {
      throw new NotFoundException('Store not found');
    }

    const product = await this.productRepository.findOne({
      where: { id: pid },
      relations: ['store'],
    });
    if (!product || product.store?.id !== store.id) {
      throw new NotFoundException('Product not found');
    }

    const origin = this.getPublicOrigin();
    const canonicalPath = `/loja/${encodeURIComponent(store.slug)}/produto/${encodeURIComponent(product.id)}`;
    const canonicalUrl = origin ? `${origin}${canonicalPath}` : canonicalPath;

    const storeName = store.name?.trim() || store.slug;
    const title = `${product.name} · ${storeName}`;
    const description = this.plainDescription(
      product.description,
      `${product.name} — ${storeName}`,
      220,
    );

    const rawImg = this.pickProductImage(product);
    const imageUrl = rawImg ? this.toAbsoluteImage(origin, rawImg) : null;

    return {
      title,
      description,
      imageUrl: imageUrl || null,
      canonicalUrl,
    };
  }
}

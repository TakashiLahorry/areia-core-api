import { Controller, Get, HttpStatus, Query } from '@nestjs/common';
import { Public } from '@/auth/decorators/public.decorator';
import { StorefrontOgService } from './storefront-og.service';

@Controller('storefront')
export class StorefrontOgController {
  constructor(private readonly storefrontOg: StorefrontOgService) {}

  @Public()
  @Get('og-meta')
  async ogMeta(
    @Query('storeSlug') storeSlug: string,
    @Query('productId') productId: string,
  ) {
    const data = await this.storefrontOg.getProductOgMeta(storeSlug, productId);
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }
}

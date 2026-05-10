import { Body, Controller, Get, HttpStatus, Post, Query } from '@nestjs/common';
import { MercadopagoService } from '../mercadopago.service';
import { Public } from '@/auth/decorators/public.decorator';

@Controller('webhook')
export class WebhookController {
  constructor(private readonly mercadopagoService: MercadopagoService) {}

  @Public()
  @Get('mercadopago')
  async challenge(@Query() query: Record<string, unknown>) {
    const result = await this.mercadopagoService.handleWebhook({
      query,
      body: {},
    });

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Mercado Pago webhook received',
      data: result,
    };
  }

  @Public()
  @Post('mercadopago')
  async handle(
    @Query() query: Record<string, unknown>,
    @Body() body: Record<string, unknown>,
  ) {
    const result = await this.mercadopagoService.handleWebhook({
      query,
      body,
    });

    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'Mercado Pago webhook processed',
      data: result,
    };
  }
}

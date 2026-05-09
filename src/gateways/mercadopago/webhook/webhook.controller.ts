import { Body, Controller, Get, HttpStatus, Post, Query } from '@nestjs/common';
import { MercadopagoService } from '../mercadopago.service';

@Controller('webhook')
export class WebhookController {
  constructor(private readonly mercadopagoService: MercadopagoService) {}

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

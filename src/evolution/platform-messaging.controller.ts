import { Body, Controller, HttpStatus, Post } from '@nestjs/common';
import { Public } from '@/auth/decorators/public.decorator';
import { EvolutionService } from './evolution.service';
import { SalesLeadDto } from './dto/sales-lead.dto';
import { BadRequestException } from '@nestjs/common';

@Controller('platform/messaging')
export class PlatformMessagingController {
  constructor(private readonly evolution: EvolutionService) {}

  @Public()
  @Post('sales-lead')
  async salesLead(@Body() dto: SalesLeadDto) {
    const instanceId = this.evolution.getSalesInstanceId();
    const target = this.evolution.getSalesWhatsappDigits();
    if (!instanceId || !target) {
      throw new BadRequestException('Sales messaging is not configured');
    }

    const message = [
      'Olá! Gostaria de adquirir/saber mais sobre a plataforma Areia.',
      '',
      '📌 *Dados do solicitante*',
      `- Nome: ${dto.name}`,
      `- E-mail: ${dto.email}`,
      `- WhatsApp: ${dto.phone}`,
      dto.storeName ? `- Loja/Empresa: ${dto.storeName}` : null,
      dto.message ? `- Mensagem: ${dto.message}` : '- Mensagem: Não informada',
      '',
      'Aguardo o retorno. Obrigado!',
    ]
      .filter((x) => x != null)
      .join('\n');

    const data = await this.evolution.sendText(instanceId, { number: target, text: message });
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }
}

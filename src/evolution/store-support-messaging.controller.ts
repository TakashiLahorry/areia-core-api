import { BadRequestException, Body, Controller, HttpStatus, Param, Post, Req } from '@nestjs/common';
import { isStoreEvolutionWhatsappRelayReady } from '@/util/order-online-whatsapp-message.util';
import { EvolutionService } from './evolution.service';
import { StoresService } from '@/stores/stores.service';
import { AuthUserPayload } from '@/users/users.service';
import { SupportTicketDto } from './dto/support-ticket.dto';

@Controller('stores/:storeId/messaging')
export class StoreSupportMessagingController {
  constructor(
    private readonly evolution: EvolutionService,
    private readonly stores: StoresService,
  ) {}

  @Post('support-ticket')
  async supportTicket(
    @Param('storeId') storeId: string,
    @Body() dto: SupportTicketDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const store = await this.stores.requireForAuthenticatedUser(storeId, req.user);
    const target = this.evolution.getSupportWhatsappDigits();
    if (!target) {
      throw new BadRequestException('Support WhatsApp is not configured on the server');
    }

    const platformInstance = this.evolution.getSupportInstanceId();
    const relayReady = isStoreEvolutionWhatsappRelayReady({
      evolutionInstanceId: store.config?.evolutionInstanceId,
      evolutionInstanceStatus: store.config?.evolutionInstanceStatus,
      storeWhatsAppNumber: store.whatsAppNumber,
    });

    let instanceName: string | undefined;
    if (dto.preferStoreWhatsappInstance && relayReady) {
      instanceName = store.config?.evolutionInstanceName?.trim() || store.slug?.trim();
    } else if (platformInstance) {
      instanceName = platformInstance;
    }

    if (!instanceName) {
      throw new BadRequestException('WhatsApp instance for support is not available');
    }

    const message = [
      'Olá, suporte Areia! Preciso de ajuda.',
      '',
      '📌 *Dados do cliente*',
      `- Loja: ${store.name}`,
      `- Usuário: ${req.user.name}`,
      `- E-mail: ${req.user.email}`,
      '',
      '🛠️ *Resumo do problema*',
      dto.message.trim(),
    ].join('\n');

    const data = await this.evolution.sendText(instanceName, { number: target, text: message });
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }
}

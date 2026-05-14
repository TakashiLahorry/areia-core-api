import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { EvolutionService } from './evolution.service';
import { StoresService } from '@/stores/stores.service';
import { AuthUserPayload } from '@/users/users.service';
import { CreateStoreEvolutionInstanceDto } from './dto/create-store-evolution-instance.dto';
import { SendEvolutionTextDto } from './dto/send-text.dto';
import { SendEvolutionMediaDto } from './dto/send-media.dto';
import { Store } from '@/stores/entities/store.entity';

const WHATSAPP_INTEGRATION = 'WHATSAPP-BAILEYS';

@Controller('stores/:storeId/evolution')
export class StoresEvolutionController {
  constructor(
    private readonly evolution: EvolutionService,
    private readonly stores: StoresService,
  ) {}

  private async loadStore(req: { user: AuthUserPayload }, storeId: string): Promise<Store> {
    return this.stores.requireForAuthenticatedUser(storeId, req.user);
  }

  private resolveAllowedInstanceName(store: Store): string {
    return store.config?.evolutionInstanceName?.trim() || store.slug?.trim() || '';
  }

  private assertInstanceMatchesStore(store: Store, instanceName: string) {
    const allowed = this.resolveAllowedInstanceName(store);
    if (!allowed || instanceName !== allowed) {
      throw new ForbiddenException('Instance does not belong to this store');
    }
  }

  @Post('instance/create')
  async createInstance(
    @Param('storeId') storeId: string,
    @Body() dto: CreateStoreEvolutionInstanceDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const store = await this.loadStore(req, storeId);
    const instanceName = store.slug.trim();
    const data = await this.evolution.createInstance({
      instanceName,
      integration: WHATSAPP_INTEGRATION,
      qrcode: dto.qrcode ?? true,
      number: dto.number.replace(/\D/g, ''),
    });
    return {
      status: 'SUCCESS',
      code: HttpStatus.CREATED,
      message: 'Evolution instance create proxied',
      data,
    };
  }

  @Get('instance/connect/:instanceName')
  async connect(
    @Param('storeId') storeId: string,
    @Param('instanceName') instanceName: string,
    @Req() req: { user: AuthUserPayload },
  ) {
    const store = await this.loadStore(req, storeId);
    this.assertInstanceMatchesStore(store, instanceName);
    const data = await this.evolution.connectInstance(instanceName);
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }

  @Post('instance/restart/:instanceName')
  async restart(
    @Param('storeId') storeId: string,
    @Param('instanceName') instanceName: string,
    @Req() req: { user: AuthUserPayload },
  ) {
    const store = await this.loadStore(req, storeId);
    this.assertInstanceMatchesStore(store, instanceName);
    const data = await this.evolution.restartInstance(instanceName);
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }

  @Delete('instance/delete/:instanceName')
  async remove(
    @Param('storeId') storeId: string,
    @Param('instanceName') instanceName: string,
    @Req() req: { user: AuthUserPayload },
  ) {
    const store = await this.loadStore(req, storeId);
    this.assertInstanceMatchesStore(store, instanceName);
    const data = await this.evolution.deleteInstance(instanceName);
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }

  @Get('instance/connection-state/:instanceName')
  async connectionState(
    @Param('storeId') storeId: string,
    @Param('instanceName') instanceName: string,
    @Req() req: { user: AuthUserPayload },
  ) {
    const store = await this.loadStore(req, storeId);
    this.assertInstanceMatchesStore(store, instanceName);
    const data = await this.evolution.getConnectionState(instanceName);
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }

  @Post('message/send-text/:instanceName')
  async sendText(
    @Param('storeId') storeId: string,
    @Param('instanceName') instanceName: string,
    @Body() dto: SendEvolutionTextDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const store = await this.loadStore(req, storeId);
    this.assertInstanceMatchesStore(store, instanceName);
    const data = await this.evolution.sendText(instanceName, {
      number: dto.number.replace(/\D/g, ''),
      text: dto.text,
    });
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }

  @Post('message/send-media/:instanceName')
  async sendMedia(
    @Param('storeId') storeId: string,
    @Param('instanceName') instanceName: string,
    @Body() dto: SendEvolutionMediaDto,
    @Req() req: { user: AuthUserPayload },
  ) {
    const store = await this.loadStore(req, storeId);
    this.assertInstanceMatchesStore(store, instanceName);
    const data = await this.evolution.sendMedia(instanceName, {
      ...dto,
      number: dto.number.replace(/\D/g, ''),
    });
    return {
      status: 'SUCCESS',
      code: HttpStatus.OK,
      message: 'OK',
      data,
    };
  }
}

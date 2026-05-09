import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { Order } from '@/orders/entities/order.entity';
import { Payment } from '@/payments/entities/payment.entity';
import { StoreConfig } from '@/store-configs/entities/store-config.entity';
import { OrderStatus } from '@/types/enums/order.enum';
import { RealtimeService } from '@/realtime/realtime.service';
import axios from 'axios';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MercadoPagoConfig, Payment as MercadoPagoPayment } from 'mercadopago';
import { Repository } from 'typeorm';

interface CreatePixPaymentInput {
  paymentId: string;
  storeId: string;
  amount: number;
  payerEmail?: string | null;
  description: string;
  orderId?: string | null;
  installmentId?: string | null;
}

interface HandleWebhookInput {
  query: Record<string, unknown>;
  body: Record<string, unknown>;
}

interface CancelPixPaymentInput {
  localPaymentId: string;
  storeId: string;
}

@Injectable()
export class MercadopagoService {
  private readonly logger = new Logger(MercadopagoService.name);

  constructor(
    @InjectRepository(StoreConfig)
    private readonly storeConfigRepository: Repository<StoreConfig>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(AccountsReceivableInfo)
    private readonly accountsReceivableInfoRepository: Repository<AccountsReceivableInfo>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly realtimeService: RealtimeService,
  ) { }

  async createPixPayment(input: CreatePixPaymentInput) {
    const storeContext = await this.getStoreGatewayContext(input.storeId);
    if (!storeContext.licenseMercadopagoEnabled) {
      throw new ConflictException(
        'Mercado Pago is disabled in tenant license features',
      );
    }

    this.ensureValidAccessToken(storeContext.mpAccessToken, input.storeId);
    const accessToken = storeContext.mpAccessToken as string;

    const client = new MercadoPagoConfig({
      accessToken: accessToken,
    });
    const mpPayment = new MercadoPagoPayment(client);

    const externalReference = this.buildExternalReference(input);
    const webhookUrl = process.env.MP_WEBHOOK_URL?.trim();

    let createdPayment: Awaited<ReturnType<MercadoPagoPayment['create']>>;
    try {
      createdPayment = await mpPayment.create({
        body: {
          transaction_amount: Number(input.amount),
          description: input.description,
          payment_method_id: 'pix',
          payer: {
            email: "areiahub@gmail.com",
          },
          external_reference: externalReference,
          ...(webhookUrl ? { notification_url: webhookUrl } : {}),
          metadata: {
            storeId: input.storeId,
            paymentId: input.paymentId,
            orderId: input.orderId ?? null,
            installmentId: input.installmentId ?? null,
          },
        },
      });
    } catch (error) {
      this.handleMercadoPagoAuthError(error, input.storeId);
      throw error;
    }

    const pixQrCode =
      createdPayment?.point_of_interaction?.transaction_data?.qr_code ?? null;
    const pixQrCodeBase64 =
      createdPayment?.point_of_interaction?.transaction_data?.qr_code_base64 ??
      null;

    await this.paymentRepository.update(
      { id: input.paymentId },
      {
        gatewayProvider: 'mercadopago',
        gatewayPaymentId: createdPayment.id ? String(createdPayment.id) : null,
        gatewayStatus: createdPayment.status ?? null,
        gatewayExternalReference: externalReference,
      },
    );

    return {
      provider: 'mercadopago',
      paymentId: createdPayment.id ? String(createdPayment.id) : null,
      status: createdPayment.status ?? null,
      statusDetail: createdPayment.status_detail ?? null,
      qrCode: pixQrCode,
      qrCodeBase64: pixQrCodeBase64,
      ticketUrl:
        createdPayment?.point_of_interaction?.transaction_data?.ticket_url ??
        null,
      publicKey: storeContext.mpPublicKey ?? null,
    };
  }

  async handleWebhook(input: HandleWebhookInput) {
    const paymentId =
      this.extractMercadoPagoPaymentId(input.body) ??
      this.extractMercadoPagoPaymentId(input.query);

    if (!paymentId) {
      this.logger.warn('Mercado Pago webhook received without payment id');
      return { processed: false, reason: 'payment_id_not_found' };
    }

    const localPayment = await this.paymentRepository.findOne({
      where: { gatewayPaymentId: paymentId },
      relations: [
        'order',
        'order.store',
        'accountsReceivable',
        'accountsReceivable.store',
        'accountsReceivableInfo',
      ],
    });

    if (!localPayment) {
      this.logger.warn(`Webhook payment id ${paymentId} not mapped locally`);
      return { processed: false, reason: 'local_payment_not_found' };
    }

    const storeId =
      localPayment.order?.store?.id ??
      localPayment.accountsReceivable?.store?.id ??
      null;
    if (!storeId) {
      throw new NotFoundException('Payment store not found');
    }

    const storeContext = await this.getStoreGatewayContext(storeId);
    this.ensureValidAccessToken(storeContext.mpAccessToken, storeId);
    const accessToken = storeContext.mpAccessToken as string;

    const client = new MercadoPagoConfig({
      accessToken,
    });
    const mpPayment = new MercadoPagoPayment(client);
    let mpStatusResponse: Awaited<ReturnType<MercadoPagoPayment['get']>>;
    try {
      mpStatusResponse = await mpPayment.get({ id: paymentId });
    } catch (error) {
      this.handleMercadoPagoAuthError(error, storeId);
      throw error;
    }

    const nextGatewayStatus = mpStatusResponse?.status ?? null;
    const shouldApprove = nextGatewayStatus === 'approved';

    localPayment.gatewayStatus = nextGatewayStatus;
    localPayment.gatewayPaidAt = shouldApprove ? new Date() : null;
    localPayment.updatedAt = new Date();
    await this.paymentRepository.save(localPayment);

    if (shouldApprove && localPayment.accountsReceivableInfo?.id) {
      const installment = await this.accountsReceivableInfoRepository.findOne({
        where: { id: localPayment.accountsReceivableInfo.id },
      });

      if (installment && installment.status !== 'paid') {
        installment.status = 'paid';
        installment.paymentDate = new Date();
        await this.accountsReceivableInfoRepository.save(installment);
      }
    }

    if (shouldApprove && localPayment.order?.id) {
      const order = await this.orderRepository.findOne({
        where: { id: localPayment.order.id },
      });

      if (order && order.status !== OrderStatus.FINALIZED) {
        order.status = OrderStatus.FINALIZED;
        order.updatedAt = new Date();
        await this.orderRepository.save(order);
      }
    }

    this.realtimeService.emitPixStatusUpdated({
      paymentId: localPayment.id,
      gatewayPaymentId: paymentId,
      status: nextGatewayStatus,
      approved: shouldApprove,
      provider: 'mercadopago',
      orderId: localPayment.order?.id ?? null,
      installmentId: localPayment.accountsReceivableInfo?.id ?? null,
    });

    return {
      processed: true,
      paymentId,
      status: nextGatewayStatus,
      approved: shouldApprove,
      payment: {
        id: localPayment.id,
        orderId: localPayment.order?.id ?? null,
        installmentId: localPayment.accountsReceivableInfo?.id ?? null,
      },
    };
  }

  async cancelPixPayment(input: CancelPixPaymentInput) {
    const payment = await this.paymentRepository.findOne({
      where: { id: input.localPaymentId },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.gatewayProvider !== 'mercadopago' || !payment.gatewayPaymentId) {
      throw new ConflictException(
        'Payment does not have an active Mercado Pago PIX charge',
      );
    }

    if (payment.gatewayStatus === 'approved') {
      throw new ConflictException(
        'Approved PIX payments cannot be cancelled',
      );
    }

    const storeContext = await this.getStoreGatewayContext(input.storeId);
    this.ensureValidAccessToken(storeContext.mpAccessToken, input.storeId);
    const accessToken = storeContext.mpAccessToken as string;

    await this.cancelGatewayPayment(payment.gatewayPaymentId, accessToken);

    payment.gatewayStatus = 'cancelled';
    payment.gatewayPaidAt = null;
    payment.updatedAt = new Date();
    await this.paymentRepository.save(payment);

    this.realtimeService.emitPixStatusUpdated({
      paymentId: payment.id,
      gatewayPaymentId: payment.gatewayPaymentId,
      status: payment.gatewayStatus,
      approved: false,
      provider: 'mercadopago',
      orderId: null,
      installmentId: payment.accountsReceivableInfo?.id ?? null,
    });

    return {
      paymentId: payment.id,
      gatewayPaymentId: payment.gatewayPaymentId,
      status: payment.gatewayStatus,
      cancelledAt: payment.updatedAt,
    };
  }

  private async getStoreGatewayContext(storeId: string) {
    const storeConfig = await this.storeConfigRepository
      .createQueryBuilder('storeConfig')
      .leftJoin('storeConfig.store', 'store')
      .leftJoin('store.tenant', 'tenant')
      .leftJoin('tenant.license', 'license')
      .addSelect('storeConfig.mpAccessToken')
      .addSelect('storeConfig.mpPublicKey')
      .where('store.id = :storeId', { storeId })
      .getOne();

    if (!storeConfig) {
      throw new NotFoundException('Store config not found');
    }

    const licenseMercadopagoEnabled =
      storeConfig.store?.tenant?.license?.features?.mercadopago ?? true;

    return {
      mpAccessToken: this.sanitizeSecret(storeConfig.mpAccessToken),
      mpPublicKey: this.sanitizeSecret(storeConfig.mpPublicKey),
      licenseMercadopagoEnabled,
    };
  }

  private sanitizeSecret(value?: string | null) {
    const sanitized = value?.trim();
    return sanitized?.length ? sanitized : null;
  }

  private ensureValidAccessToken(token: string | null, storeId: string) {
    if (!token) {
      throw new ConflictException(
        `Store ${storeId} is not configured with Mercado Pago access token`,
      );
    }
  }

  private buildExternalReference(input: CreatePixPaymentInput) {
    const scope = input.installmentId ? 'installment' : 'order';
    const scopeId = input.installmentId ?? input.orderId ?? 'unknown';
    return `store:${input.storeId}|payment:${input.paymentId}|${scope}:${scopeId}`;
  }

  private extractMercadoPagoPaymentId(payload: Record<string, unknown>) {
    const data = (payload?.data as Record<string, unknown> | undefined) ?? {};
    const nestedId = data?.id;
    const directId = payload?.id;
    const queryId = payload?.['data.id'];

    if (typeof nestedId === 'string' || typeof nestedId === 'number') {
      return String(nestedId);
    }
    if (typeof directId === 'string' || typeof directId === 'number') {
      return String(directId);
    }
    if (typeof queryId === 'string' || typeof queryId === 'number') {
      return String(queryId);
    }
    return null;
  }

  private handleMercadoPagoAuthError(error: unknown, storeId: string) {
    const status = (error as { status?: number })?.status;
    const message = (error as { message?: string })?.message;
    const unauthorizedByText =
      typeof message === 'string' &&
      message.toLowerCase().includes('access_token');

    if (status === 401 || unauthorizedByText) {
      throw new BadRequestException(
        `Mercado Pago token is invalid for store ${storeId}. Please review mpAccessToken.`,
      );
    }
  }

  private async cancelGatewayPayment(gatewayPaymentId: string, accessToken: string) {
    try {
      await axios.put(
        `https://api.mercadopago.com/v1/payments/${gatewayPaymentId}`,
        { status: 'cancelled' },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        throw new BadRequestException(
          'Mercado Pago credentials are invalid for cancelling this payment',
        );
      }

      throw new ConflictException(
        'Unable to cancel PIX payment at Mercado Pago',
      );
    }
  }
}

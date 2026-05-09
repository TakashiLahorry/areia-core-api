import { Injectable } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';

interface PixStatusPayload {
  paymentId: string;
  gatewayPaymentId: string | null;
  status: string | null;
  approved: boolean;
  provider: string;
  orderId: string | null;
  installmentId: string | null;
}

@Injectable()
export class RealtimeService {
  constructor(private readonly realtimeGateway: RealtimeGateway) {}

  emitPixStatusUpdated(payload: PixStatusPayload) {
    const room = this.realtimeGateway.getPixPaymentRoom(payload.paymentId);
    this.realtimeGateway.server.to(room).emit('pix:status', payload);
  }
}

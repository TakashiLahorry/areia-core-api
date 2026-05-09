import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';

interface PixWatchPayload {
  paymentId?: string;
}

@WebSocketGateway({
  namespace: 'payments',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);
  @WebSocketServer()
  server!: Server;

  @SubscribeMessage('pix:watch')
  handleWatchPayment(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: PixWatchPayload,
  ) {
    const paymentId = payload?.paymentId?.trim();
    if (!paymentId) {
      return {
        ok: false,
        reason: 'missing_payment_id',
      };
    }

    const room = this.getPixPaymentRoom(paymentId);
    client.join(room);
    return {
      ok: true,
      room,
    };
  }

  @SubscribeMessage('pix:unwatch')
  handleUnwatchPayment(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: PixWatchPayload,
  ) {
    const paymentId = payload?.paymentId?.trim();
    if (!paymentId) {
      return {
        ok: false,
        reason: 'missing_payment_id',
      };
    }

    const room = this.getPixPaymentRoom(paymentId);
    client.leave(room);
    return {
      ok: true,
      room,
    };
  }

  handleConnection(client: Socket) {
    this.logger.debug(`Realtime client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Realtime client disconnected: ${client.id}`);
  }

  getPixPaymentRoom(paymentId: string) {
    return `pix-payment:${paymentId}`;
  }
}

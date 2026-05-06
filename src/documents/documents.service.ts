import { Order } from '@/orders/entities/order.entity';
import { Payment } from '@/payments/entities/payment.entity';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { sanitizeFilenamePart } from './mappers/format-brl';
import { buildOrderSaleView, buildPaymentReceiptView } from './mappers/order-document.mapper';
import { PdfRendererService } from './pdf-renderer.service';
import { buildOrderSaleHtml } from './templates/order-sale.voucher';
import { buildPaymentReceiptHtml } from './templates/payment-receipt.voucher';

export interface PdfResult {
  buffer: Buffer;
  filename: string;
}

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,

    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,

    private readonly pdfRenderer: PdfRendererService,
  ) {}

  async getPedidoPdf(orderId: string): Promise<PdfResult> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
      relations: ['customer', 'store', 'items', 'items.product', 'items.variant'],
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const view = buildOrderSaleView(order);
    const html = buildOrderSaleHtml(view);
    const buffer = await this.pdfRenderer.htmlToPdf(html);

    return {
      buffer,
      filename: sanitizeFilenamePart(`pedido-${order.code}.pdf`),
    };
  }

  async getRecebimentoPdf(orderId: string): Promise<PdfResult> {
    const payment = await this.paymentRepository.findOne({
      where: { order: { id: orderId } },
      relations: ['order', 'order.customer', 'order.store', 'paymentInfos', 'paymentInfos.paymentForm'],
    });

    if (!payment || !payment.order) {
      throw new NotFoundException('No payment recorded for this order');
    }

    const view = buildPaymentReceiptView(payment);
    const html = buildPaymentReceiptHtml(view);
    const buffer = await this.pdfRenderer.htmlToPdf(html);

    const code = payment.order.code;

    return {
      buffer,
      filename: sanitizeFilenamePart(`recebimento-${code}.pdf`),
    };
  }
}

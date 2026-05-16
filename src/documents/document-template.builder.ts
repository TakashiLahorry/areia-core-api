import {
  buildInstallmentPaymentReceiptView,
  buildInstallmentReceiptView,
  buildOrderSaleView,
  buildPaymentReceiptView,
} from './mappers/order-document.mapper';
import type { PdfPrintLayout, PrintTemplateModel } from './types/print-layout';
import { pdfLayoutFromTemplate } from './types/print-layout';
import { buildOrderSaleHtml } from './templates/order-sale.voucher';
import { buildPaymentReceiptHtml } from './templates/payment-receipt.voucher';
import { buildInstallmentReceiptHtml } from './templates/installment-receipt.voucher';
import { buildOrderSaleReducedHtml } from './templates/thermal/order-sale.reduced';
import { buildPaymentReceiptReducedHtml } from './templates/thermal/payment-receipt.reduced';
import type { Order } from '@/orders/entities/order.entity';
import type { Payment } from '@/payments/entities/payment.entity';
import type { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';

export interface BuiltDocument {
  html: string;
  layout: PdfPrintLayout;
}

const ORDER_REDUCED_SUBTITLE = 'Pedido auxiliar para conferência';

export function buildOrderDocument(
  order: Order,
  templateModel: PrintTemplateModel | undefined,
): BuiltDocument {
  const model = templateModel ?? 'a4';
  const view = buildOrderSaleView(order);
  const layout = pdfLayoutFromTemplate(model);

  if (model === 'reduced') {
    return {
      html: buildOrderSaleReducedHtml({
        ...view,
        subtitle: ORDER_REDUCED_SUBTITLE,
      }),
      layout,
    };
  }

  return { html: buildOrderSaleHtml(view), layout };
}

export function buildPaymentReceiptDocument(
  payment: Payment,
  templateModel: PrintTemplateModel | undefined,
): BuiltDocument {
  const model = templateModel ?? 'a4';
  const view = buildPaymentReceiptView(payment);
  const layout = pdfLayoutFromTemplate(model);

  if (model === 'reduced') {
    return { html: buildPaymentReceiptReducedHtml(view), layout };
  }

  return { html: buildPaymentReceiptHtml(view), layout };
}

export function buildInstallmentReceiptDocument(
  installment: AccountsReceivableInfo,
  order: Order,
  templateModel: PrintTemplateModel | undefined,
): BuiltDocument {
  const model = templateModel ?? 'a4';
  const layout = pdfLayoutFromTemplate(model);

  if (model === 'reduced') {
    const view = buildInstallmentPaymentReceiptView(
      installment,
      order.code,
      order.store?.name ?? 'Loja',
      order.store?.logoUrl ?? null,
      order.customer?.name ?? '—',
    );
    return { html: buildPaymentReceiptReducedHtml(view), layout };
  }

  const view = buildInstallmentReceiptView(
    installment,
    order.code,
    order.store?.name ?? 'Loja',
    order.store?.logoUrl ?? null,
    order.customer?.name ?? '—',
  );

  return { html: buildInstallmentReceiptHtml(view), layout };
}

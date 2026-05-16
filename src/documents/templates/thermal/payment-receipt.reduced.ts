import type { PaymentReceiptView } from '../../mappers/order-document.mapper';
import { thermalDocumentShell, thermalLogoHtml } from './shared';

function paymentRowsHtml(v: PaymentReceiptView): string {
  if (v.paymentRows.length === 0) {
    return '<div class="row"><span class="val">—</span><span class="val">—</span></div>';
  }
  return v.paymentRows
    .map(
      (row) =>
        `<div class="row"><span class="val val-strong">${row.nameHtml}</span><span class="val val-strong">${row.amount}</span></div>`,
    )
    .join('');
}

export function buildPaymentReceiptReducedHtml(v: PaymentReceiptView): string {
  const receivedByRow = v.receivedByName
    ? `<div class="row"><span class="lbl">Recebido por</span><span class="val val-strong">${v.receivedByName}</span></div>`
    : '';

  const body = [
    '<div class="center">',
    thermalLogoHtml(v.storeLogoUrl),
    '<p class="brand">',
    v.brandName,
    '</p>',
    '<p class="doc-title">',
    v.subtitle,
    '</p>',
    '</div>',
    '<hr class="sep"/>',
    '<div class="kv-block">',
    '<div class="row"><span class="lbl">Pedido</span><span class="val val-strong">',
    v.orderCode,
    '</span></div>',
    '<div class="row"><span class="lbl">Cliente</span><span class="val val-strong">',
    v.customerName,
    '</span></div>',
    '<div class="row"><span class="lbl">Emitido em</span><span class="val val-strong">',
    v.issuedAt,
    '</span></div>',
    receivedByRow,
    '</div>',
    '<hr class="sep"/>',
    '<p class="section-title">Formas de pagamento</p>',
    '<div class="pay-head"><span>Forma</span><span>Valor</span></div>',
    paymentRowsHtml(v),
    '<hr class="sep"/>',
    '<div class="kv-block">',
    '<div class="row"><span class="lbl">Desconto</span><span class="val">',
    v.discount,
    '</span></div>',
    '<div class="row"><span class="lbl">Total a receber</span><span class="val val-strong">',
    v.totalDue,
    '</span></div>',
    '<div class="row"><span class="lbl">Total recebido</span><span class="val val-strong">',
    v.totalPaid,
    '</span></div>',
    '</div>',
    '<div class="status-box">',
    '<p class="lbl">Status</p>',
    '<p class="val">Recebimento conferido</p>',
    '</div>',
    '<hr class="sep"/>',
    '<p class="footer-note">Comprovante auxiliar para conferência de valores pagos pelo cliente.</p>',
    '<p class="footer-note">Documento não fiscal. Não substitui documento fiscal.</p>',
  ].join('');

  return thermalDocumentShell(body);
}

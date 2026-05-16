import type { OrderSaleView } from '../../mappers/order-document.mapper';
import { thermalDocumentShell, thermalLogoHtml } from './shared';

function itemBlock(item: OrderSaleView['items'][number]): string {
  return [
    '<div class="item-name">',
    item.nameHtml,
    '</div>',
    '<div class="item-price">',
    '<span>',
    item.qty,
    ' x ',
    item.unit,
    '</span>',
    '<span class="val-strong">',
    item.lineTotal,
    '</span>',
    '</div>',
  ].join('');
}

export function buildOrderSaleReducedHtml(v: OrderSaleView): string {
  const itemsHtml = v.items.map(itemBlock).join('');
  const sellerRow = v.sellerName
    ? [
        '<div class="row"><span class="lbl">Vendedor</span>',
        '<span class="val val-strong">',
        v.sellerName,
        '</span></div>',
      ].join('')
    : '';

  const body = [
    '<div class="center">',
    thermalLogoHtml(v.storeLogoUrl),
    '<p class="brand">',
    v.storeName,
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
    '<div class="row"><span class="lbl">Data</span><span class="val">',
    v.issuedAt,
    '</span></div>',
    '<div class="row"><span class="lbl">Status</span><span class="val val-strong">',
    v.statusLabel,
    '</span></div>',
    '<div class="row"><span class="lbl">Canal</span><span class="val val-strong">',
    v.channelLabel,
    '</span></div>',
    sellerRow,
    '</div>',
    '<hr class="sep"/>',
    '<p class="section-title">Cliente</p>',
    '<div class="kv-block">',
    '<div class="row"><span class="lbl">Nome</span><span class="val">',
    v.customerName,
    '</span></div>',
    '<div class="row"><span class="lbl">Telefone</span><span class="val">',
    v.customerPhone,
    '</span></div>',
    '</div>',
    '<hr class="sep"/>',
    '<p class="section-title">Itens</p>',
    itemsHtml || '<p class="muted">Nenhum item</p>',
    '<hr class="sep"/>',
    '<p class="section-title">Resumo</p>',
    '<div class="kv-block">',
    '<div class="row"><span class="lbl">Subtotal</span><span class="val">',
    v.finalSubtotal,
    '</span></div>',
    '<div class="row"><span class="lbl">Desconto</span><span class="val">',
    v.finalDiscount,
    '</span></div>',
    '</div>',
    '<div class="total-row"><span>TOTAL</span><span>',
    v.finalTotalBanner,
    '</span></div>',
    '<p class="sep-strong">==================</p>',
    '<p class="footer-note">Este documento apresenta os itens, valores e condições do pedido para conferência. Não substitui documento fiscal.</p>',
    '<p class="sep-strong">==================</p>',
  ].join('');

  return thermalDocumentShell(body);
}

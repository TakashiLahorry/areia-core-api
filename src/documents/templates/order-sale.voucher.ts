import type { OrderSaleView } from '../mappers/order-document.mapper';

function headerLogo(v: OrderSaleView): string {
  const raw = v.storeLogoUrl?.trim();
  if (raw && /^https:\/\//i.test(raw)) {
    const src = encodeURI(raw);
    return `<div class="brand-mark"><img class="brand-img" src="${src}" alt="" referrerpolicy="no-referrer"/></div>`;
  }
  return '';
}

export function buildOrderSaleHtml(v: OrderSaleView): string {
  const statusBadgeClass = v.statusIsDelivered ? 'status-pill status-pill--ok' : 'status-pill status-pill--muted';

  const rows = v.items
    .map(
      r => `
    <div class="grid-row prod-row">
      <div class="col-prod"><span class="prod-name">${r.nameHtml}</span></div>
      <div class="col-qty">${r.qty}</div>
      <div class="col-num">${r.unit}</div>
      <div class="col-num">${r.lineTotal}</div>
    </div>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet"/>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
    color: #0f172a;
    background: #fafafa;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page { max-width: 820px; margin: 0 auto; padding: 8px 0 24px; }
  .card { background: #fff; border-radius: 10px; }
  .muted { color: #64748b; font-weight: 400; }
  .hdr { display: flex; gap: 20px; justify-content: space-between; align-items: flex-start; padding: 4px 0 16px; }
  .hdr-left { display: flex; gap: 14px; align-items: center; flex: 1; min-width: 0; }
  .brand-mark { width: 56px; height: 56px; border-radius: 12px; overflow: hidden; flex-shrink: 0; border: 1px solid #dce3f2; background: #ffffff; display: flex; align-items: center; justify-content: center; }
  .brand-img { width: 100%; height: 100%; object-fit: cover; }
  .brand-block h1 { margin: 0 0 4px; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
  .tagline { margin: 0; font-size: 12px; color: #64748b; max-width: 280px; line-height: 1.35; }
  .meta-box { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; min-width: 220px; font-size: 12px; background: #fff; }
  .meta-row { display: flex; justify-content: space-between; gap: 10px; margin: 4px 0; }
  .meta-row .lbl { color: #64748b; }
  .meta-row .val { font-weight: 700; color: #0f172a; }
  .status-pill {
    display: inline-block;
    padding: 2px 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
  }
  .status-pill--ok { background: #081a3a; color: #fff; }
  .status-pill--muted { background: #e5e7eb; color: #334155; }
  .cols { display: flex; gap: 16px; margin-top: 4px; }
  .panel { flex: 1; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 14px; min-height: 120px; }
  .panel-h { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; font-size: 12px; font-weight: 700; color: #081a3a; letter-spacing: 0.04em; }
  .kv { display: flex; gap: 8px; align-items: baseline; margin: 6px 0; font-size: 13px; }
  .kv .k { color: #64748b; min-width: 72px; }
  .kv .v { font-weight: 600; }
  .fin-row { display: flex; justify-content: space-between; font-size: 13px; margin: 6px 0; }
  .fin-row .k { color: #64748b; }
  .fin-row .v { font-weight: 600; }
  .divider { border: 0; border-top: 1px solid #e5e7eb; margin: 10px 0 8px; }
  .fin-total { font-size: 16px; font-weight: 700; color: #081a3a; justify-content: space-between; display: flex; margin-top: 6px; }
  .thead { display: grid; grid-template-columns: minmax(0,1fr) 48px 88px 88px; gap: 6px;
    background: linear-gradient(120deg, #0a1733, #142a57); color: #fff; font-size: 12px; font-weight: 700;
    padding: 10px 12px 10px 10px; margin-top: 16px; border-radius: 8px 8px 0 0; }
  .thead .c-q { text-align: center; }
  .thead .c-n { text-align: right; }
  .tbl-body { border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px; overflow: hidden; background: #fff; }
  .grid-row {
    display: grid; grid-template-columns: minmax(0,1fr) 48px 88px 88px; gap: 6px;
    align-items: center; padding: 12px 10px;
    border-top: 1px solid #f1f5f9;
  }
  .col-prod { display: flex; align-items: center; gap: 10px; min-width: 0; font-size: 13px; font-weight: 600; }
  .prod-name { min-width: 0; overflow-wrap: anywhere; }
  .col-qty { text-align: center; font-weight: 600; color: #334155; font-size: 13px; }
  .col-num { text-align: right; font-size: 13px; font-weight: 600; }
  .totals-wrap { display: flex; justify-content: flex-end; margin-top: 14px; }
  .totals-box { border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; width: min(340px, 100%); background: #fff; }
  .totals-inner { padding: 10px 14px 0; font-size: 13px; }
  .banner { background: #f1f5ff; color: #081a3a; padding: 12px 14px;
    font-size: 16px; font-weight: 700; display: flex; justify-content: space-between; align-items: center;
    margin-top: 10px;
  }
  .note-wrap { margin-top: 14px; }
  .note {
    border: 1px solid #d6dff3; background: #f7f9ff; border-radius: 8px;
    padding: 10px 12px 10px 10px;
    font-size: 12px;
    color: #334155;
    display: block;
    line-height: 1.45;
  }
</style>
</head>
<body>
  <div class="page card" style="padding: 22px;">
    <header class="hdr">
      <div class="hdr-left">
        ${headerLogo(v)}
        <div class="brand-block">
          <h1>${v.storeName}</h1>
          <p class="tagline">${v.subtitle}</p>
        </div>
      </div>
      <div class="meta-box">
        <div class="meta-row"><span class="lbl">Pedido:</span><span class="val">${v.orderCode}</span></div>
        <div class="meta-row"><span class="lbl">Emissão:</span><span class="val">${v.issuedAt}</span></div>
        <div class="meta-row"><span class="lbl">Status:</span><span class="${statusBadgeClass}">${v.statusLabel}</span></div>
        <div class="meta-row"><span class="lbl">Canal:</span><span class="val">${v.channelLabel}</span></div>
      </div>
    </header>

    <div class="cols">
      <div class="panel">
        <div class="panel-h">CLIENTE</div>
        <div class="kv"><span class="k">Nome:</span><span class="v">${v.customerName}</span></div>
        <div class="kv"><span class="k">Telefone:</span><span class="v">${v.customerPhone}</span></div>
        <div class="kv"><span class="k">E-mail:</span><span class="v">${v.customerEmail}</span></div>
      </div>
      <div class="panel">
        <div class="panel-h">RESUMO FINANCEIRO</div>
        <div class="fin-row"><span class="k">Itens:</span><span class="v">${v.itemsCountLabel}</span></div>
        <div class="fin-row"><span class="k">Subtotal:</span><span class="v">${v.subtotal}</span></div>
        <div class="fin-row"><span class="k">Desconto:</span><span class="v">${v.discount}</span></div>
        <hr class="divider"/>
        <div class="fin-total"><span class="k">Total</span><span class="v">${v.totalGreen}</span></div>
      </div>
    </div>

    <div class="thead">
      <div>Produto / Variante</div>
      <div class="c-q">Qtd</div>
      <div class="c-n">Unitário</div>
      <div class="c-n">Total</div>
    </div>
    <div class="tbl-body">${rows}</div>

    <div class="totals-wrap">
      <div class="totals-box">
        <div class="totals-inner">
          <div class="fin-row"><span class="k">Subtotal</span><span class="v">${v.finalSubtotal}</span></div>
          <div class="fin-row"><span class="k">Desconto</span><span class="v">${v.finalDiscount}</span></div>
        </div>
        <div class="banner">
          <span>Valor total do pedido</span>
          <span>${v.finalTotalBanner}</span>
        </div>
      </div>
    </div>

    <div class="note-wrap">
      <div class="note">
        <span>Este documento apresenta os itens, valores e condições do pedido para conferência. Não substitui documento fiscal.</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

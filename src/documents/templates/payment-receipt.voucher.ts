import type { PaymentReceiptView } from '../mappers/order-document.mapper';

function pixCell(nameHtml: string, amount: string): string {
  return `
  <div class="pay-grid pay-data">
    <div class="pay-forma">${nameHtml}</div>
    <div class="pay-val">${amount}</div>
  </div>`;
}

function headerLogo(v: PaymentReceiptView): string {
  const raw = v.storeLogoUrl?.trim();
  if (raw && /^https:\/\//i.test(raw)) {
    const src = encodeURI(raw);
    return `<div class="logo-ring"><img class="logo-img" src="${src}" alt="" referrerpolicy="no-referrer"/></div>`;
  }
  return '';
}

export function buildPaymentReceiptHtml(v: PaymentReceiptView): string {
  const payRows =
    v.paymentRows.length > 0
      ? v.paymentRows.map(pi => pixCell(pi.nameHtml, pi.amount)).join('')
      : `
  <div class="pay-grid pay-data muted-row">
    <div class="pay-forma">—</div>
    <div class="pay-val">—</div>
  </div>`;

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
    font-family: Inter, ui-sans-serif, system-ui, sans-serif;
    background: #f4f6f8;
    color: #0f172a;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .sheet { max-width: 540px; margin: 24px auto; background: #fff; border-radius: 14px; border: 1px solid #e5e7eb; padding: 28px 28px 24px; }
  .center { text-align: center; }
  .logo-ring { margin: 0 auto 12px; width: 72px; height: 72px; border-radius: 12px; display:flex; align-items:center; justify-content:center; border: 1px solid #d6def0; background: #fff; overflow: hidden; }
  .logo-img { width: 100%; height: 100%; object-fit: cover; }
  h1 { margin: 8px 0 6px; font-size: 26px; font-weight: 700; letter-spacing: -0.03em; color: #0f172a; }
  .sub { margin: 0; font-size: 13px; color: #64748b; }
  .kv-card { margin-top: 22px; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; }
  .kv-row { display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-top: 1px solid #f1f5f9; }
  .kv-row:first-child { border-top: none; }
  .lbl { font-size: 12px; color: #64748b; margin: 0 0 4px; }
  .val { margin: 0; font-size: 14px; font-weight: 700; }
  .section-lbl { font-size: 11px; font-weight: 700; color: #94a3b8; letter-spacing: 0.08em; margin: 20px 0 8px; }
  .pay-wrap { border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; }
  .pay-grid { display: grid; grid-template-columns: minmax(0,1fr) 100px; gap: 8px; padding: 10px 12px; align-items: center; }
  .pay-head { font-size: 12px; font-weight: 700; color: #64748b; background: #fafafa; border-bottom: 1px solid #f1f5f9; }
  .pay-head .pay-val { text-align: right; }
  .pay-data { font-size: 13px; }
  .pay-forma { display: flex; align-items: center; gap: 10px; font-weight: 600; }
  .pay-val { text-align: right; font-weight: 700; }
  .muted-row { color: #64748b; }
  .tot-box { margin-top: 16px; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; }
  .tot-row { display: flex; justify-content: space-between; padding: 10px 14px; font-size: 13px; border-top: 1px solid #f1f5f9; }
  .tot-row:first-child { border-top: none; }
  .tot-row .k { color: #475569; }
  .highlight { background: #f1f5ff; color: #081a3a; font-weight: 700; }
  .status-card { margin-top: 16px; padding: 12px 14px; border-radius: 10px;
    background: #f1f5ff; border: 1px solid #c5d1ef; display: block; }
  .status-meta .lbl { margin: 0 0 2px; }
  .status-meta .val-green { margin: 0; font-size: 15px; font-weight: 700; color: #081a3a; }
  .note {
    margin-top: 14px;
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid #d6dff3;
    background: #f7f9ff;
    font-size: 11px;
    color: #475569;
    display: block; line-height: 1.45;
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="center">${headerLogo(v)}<h1>${v.brandName}</h1><p class="sub">${v.subtitle}</p></div>

    <div class="kv-card">
      <div class="kv-row">
        <div><p class="lbl">Pedido</p><p class="val">${v.orderCode}</p></div>
      </div>
      <div class="kv-row">
        <div><p class="lbl">Cliente</p><p class="val">${v.customerName}</p></div>
      </div>
      <div class="kv-row">
        <div><p class="lbl">Emitido em</p><p class="val">${v.issuedAt}</p></div>
      </div>
    </div>

    <div class="section-lbl">FORMAS DE PAGAMENTO</div>
    <div class="pay-wrap">
      <div class="pay-grid pay-head"><div class="pay-forma">Forma</div><div class="pay-val">Valor</div></div>
      ${payRows}
    </div>

    <div class="tot-box">
      <div class="tot-row"><span class="k">Desconto</span><span>${v.discount}</span></div>
      <div class="tot-row"><span class="k">Total a receber</span><span style="font-weight:700">${v.totalDue}</span></div>
      <div class="tot-row highlight"><span class="k">Total recebido</span><span>${v.totalPaid}</span></div>
    </div>

    <div class="status-card">
      <div class="status-meta"><p class="lbl">Status</p><p class="val-green">Recebimento conferido</p></div>
    </div>

    <div class="note">
      <span>Comprovante auxiliar para conferência de valores pagos pelo cliente.</span>
    </div>
  </div>
</body>
</html>`;
}

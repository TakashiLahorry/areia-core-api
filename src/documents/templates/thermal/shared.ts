export function thermalLogoHtml(logoUrl: string | null | undefined, sizePx = 40): string {
  const raw = logoUrl?.trim();
  if (raw && /^https:\/\//i.test(raw)) {
    const src = encodeURI(raw);
    return `<div class="logo-wrap"><img class="logo" src="${src}" alt="" width="${sizePx}" height="${sizePx}" referrerpolicy="no-referrer"/></div>`;
  }
  return '';
}

export function thermalDocumentShell(bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<style>
  @page {
    size: 80mm auto;
    margin: 2mm;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 76mm;
    max-width: 76mm;
    font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
    font-size: 11px;
    line-height: 1.4;
    color: #0f172a;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .wrap { padding: 2mm 0 4mm; }
  .center { text-align: center; }
  .logo-wrap { margin: 0 auto 6px; width: 40px; height: 40px; border-radius: 50%; overflow: hidden; }
  .logo { width: 100%; height: 100%; object-fit: cover; display: block; }
  .brand { font-size: 15px; font-weight: 700; letter-spacing: 0.04em; margin: 0 0 2px; }
  .doc-title { font-size: 10px; color: #475569; margin: 0 0 8px; line-height: 1.35; }
  .sep { border: 0; border-top: 1px dashed #94a3b8; margin: 8px 0; }
  .sep-solid { border-top-style: solid; border-color: #cbd5e1; }
  .sep-strong {
    border: 0;
    text-align: center;
    font-size: 10px;
    letter-spacing: 0.02em;
    color: #64748b;
    margin: 8px 0;
    overflow: hidden;
    white-space: nowrap;
  }
  .section-title {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    margin: 0 0 6px;
    text-transform: uppercase;
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    margin: 3px 0;
    align-items: baseline;
  }
  .row .lbl { color: #475569; flex-shrink: 0; }
  .row .val { font-weight: 600; text-align: right; word-break: break-word; }
  .row .val-strong { font-weight: 700; }
  .kv-block .row .val { max-width: 58%; }
  .item-name {
    font-weight: 700;
    font-size: 10px;
    text-transform: uppercase;
    margin: 6px 0 4px;
    word-break: break-word;
  }
  .item-price { display: flex; justify-content: space-between; gap: 4px; margin-bottom: 4px; }
  .total-row {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    margin-top: 6px;
    font-size: 13px;
    font-weight: 700;
  }
  .footer-note {
    font-size: 9px;
    color: #475569;
    text-align: center;
    line-height: 1.45;
    margin: 0;
  }
  .pay-head {
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    color: #64748b;
    margin-bottom: 4px;
  }
  .muted { color: #64748b; font-weight: 400; }
  .status-box {
    margin-top: 8px;
    padding: 6px 8px;
    border: 1px dashed #94a3b8;
    border-radius: 4px;
    text-align: center;
  }
  .status-box .lbl { font-size: 9px; color: #64748b; margin: 0 0 2px; }
  .status-box .val { font-size: 11px; font-weight: 700; margin: 0; }
</style>
</head>
<body>
  <div class="wrap">
    ${bodyHtml}
  </div>
</body>
</html>`;
}

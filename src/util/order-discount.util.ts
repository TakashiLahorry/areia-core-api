/** Valor em R$ descontado do subtotal, conforme tipo armazenado no pedido. */
export function orderDiscountAmountBrl(
  subtotal: number,
  discountType: 'percentage' | 'fixed' | undefined,
  discountRaw: number,
): number {
  const sub = Math.max(0, Number(subtotal) || 0);
  const raw = Math.max(0, Number(discountRaw) || 0);
  const type = discountType ?? 'fixed';
  if (type === 'percentage') {
    const pct = Math.min(100, raw);
    return Math.min(sub, Math.round(sub * (pct / 100) * 100) / 100);
  }
  return Math.min(sub, raw);
}

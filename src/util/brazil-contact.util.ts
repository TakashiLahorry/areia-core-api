export function digitsOnly(s: string): string {
  return s.replace(/\D/g, '');
}

export function formatPhoneDisplay(digits: string): string {
  const d = digitsOnly(digits).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length === 1) return `(${d}`;
  const dd = d.slice(0, 2);
  if (d.length === 2) return `(${dd})`;
  if (d.length === 3) return `(${dd}) ${d[2]}`;
  if (d.length <= 7) return `(${dd}) ${d[2]} ${d.slice(3)}`;
  return `(${dd}) ${d[2]} ${d.slice(3, 7)}-${d.slice(7, 11)}`;
}

export function formatWhatsappDisplay(digits: string): string {
  const d = digitsOnly(digits).slice(0, 10);
  if (d.length === 0) return '';
  const dd = d.slice(0, 2);
  if (d.length <= 2) return `(${dd}${d.length === 2 ? ')' : ''}`;
  const rest = d.slice(2, 10);
  if (rest.length <= 4) return `(${dd}) ${rest}`;
  return `(${dd}) ${rest.slice(0, 4)}-${rest.slice(4, 8)}`;
}

export function formatCepDisplay(digits: string): string {
  const d = digitsOnly(digits).slice(0, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5)}`;
}

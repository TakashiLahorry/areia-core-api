const moneyFmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const dateFmt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'medium',
});

export function formatBRL(value: number | string): string {
  return moneyFmt.format(Number(value));
}

export function formatDateTime(date: Date): string {
  return dateFmt.format(date);
}

export function escapeHtml(s: string | null | undefined): string {
  if (s == null || s === '') {
    return '';
  }
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function sanitizeFilenamePart(s: string): string {
  return s.replace(/[^a-zA-Z0-9._-]/g, '-');
}

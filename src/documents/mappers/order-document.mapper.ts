import { AccountsReceivableInfo } from '@/accounts_receivable_info/entities/accounts_receivable_info.entity';
import { Order } from '@/orders/entities/order.entity';
import { Payment } from '@/payments/entities/payment.entity';
import { OrderChannel, OrderStatus } from '@/types/enums/order.enum';
import { escapeHtml, formatBRL, formatDateTime } from './format-brl';

function orderStatusLabel(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    [OrderStatus.PENDING]: 'Pendente',
    [OrderStatus.CONFIRMED]: 'Confirmado',
    [OrderStatus.PREPARING]: 'Em preparação',
    [OrderStatus.DELIVERED]: 'Entregue',
    [OrderStatus.FINALIZED]: 'Finalizado',
    [OrderStatus.CANCELLED]: 'Cancelado',
  };
  return map[status] ?? status;
}

function channelLabel(channel: OrderChannel): string {
  const map: Record<OrderChannel, string> = {
    [OrderChannel.ONLINE]: 'Online',
    [OrderChannel.PDV]: 'PDV',
  };
  return map[channel] ?? channel;
}

export interface OrderSaleView {
  storeName: string;
  storeLogoUrl?: string | null;
  subtitle: string;
  orderCode: string;
  issuedAt: string;
  statusLabel: string;
  /** Badge verde apenas quando conferido como entregue */
  statusIsDelivered: boolean;
  channelLabel: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  itemsCountLabel: string;
  subtotal: string;
  discount: string;
  totalGreen: string;
  items: { nameHtml: string; qty: string; unit: string; lineTotal: string }[];
  finalSubtotal: string;
  finalDiscount: string;
  finalTotalBanner: string;
}

export interface PaymentReceiptView {
  brandName: string;
  storeLogoUrl?: string | null;
  subtitle: string;
  orderCode: string;
  customerName: string;
  issuedAt: string;
  paymentRows: { nameHtml: string; amount: string }[];
  discount: string;
  totalDue: string;
  totalPaid: string;
}

export interface InstallmentReceiptView {
  brandName: string;
  storeLogoUrl?: string | null;
  subtitle: string;
  orderCode: string;
  customerName: string;
  issuedAt: string;
  installmentNumber: string;
  installmentAmount: string;
  dueDate: string;
  paymentDate: string;
  penaltyFee: string;
  interestFee: string;
  totalAmount: string;
  status: string;
}

export function buildOrderSaleView(order: Order): OrderSaleView {
  const items = [...(order.items ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  const itemRows = items.map((it) => {
    const base = escapeHtml(it.product?.name ?? 'Produto');
    const vn = it.variant?.name;
    const nameHtml =
      vn && vn.trim().length > 0
        ? `${base} <span class="muted">/ ${escapeHtml(vn)}</span>`
        : base;

    return {
      nameHtml,
      qty: String(it.quantity),
      unit: formatBRL(it.unitPrice),
      lineTotal: formatBRL(it.total),
    };
  });

  const c = order.customer;
  const email = c?.email?.trim();
  const displayEmail = email && email.length > 0 ? email : '—';

  return {
    storeName: escapeHtml(order.store?.name ?? 'Loja'),
    storeLogoUrl: order.store?.logoUrl ?? null,
    subtitle: 'Pedido de venda — documento auxiliar para conferência',
    orderCode: escapeHtml(order.code),
    issuedAt: formatDateTime(order.createdAt ?? new Date()),
    statusLabel: orderStatusLabel(order.status),
    statusIsDelivered:
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.FINALIZED,
    channelLabel: channelLabel(order.channel),
    customerName: escapeHtml(c?.name ?? '—'),
    customerPhone: escapeHtml(c?.phone ?? '—'),
    customerEmail: escapeHtml(displayEmail),
    itemsCountLabel: String(items.length),
    subtotal: formatBRL(order.subtotal),
    discount: `-${formatBRL(Number(order.discount ?? 0))}`,
    totalGreen: formatBRL(order.total),
    items: itemRows,
    finalSubtotal: formatBRL(order.subtotal),
    finalDiscount: `-${formatBRL(Number(order.discount ?? 0))}`,
    finalTotalBanner: formatBRL(order.total),
  };
}

export function buildPaymentReceiptView(payment: Payment): PaymentReceiptView {
  const order = payment.order;
  const c = order?.customer;

  const rows =
    payment.paymentInfos?.map((pi) => ({
      nameHtml: escapeHtml(pi.paymentForm?.name ?? 'Pagamento'),
      amount: formatBRL(pi.amount),
    })) ?? [];

  const discStr = `-${formatBRL(Number(payment.discount ?? 0))}`;

  return {
    brandName: escapeHtml(order?.store?.name ?? 'Loja'),
    storeLogoUrl: order?.store?.logoUrl ?? null,
    subtitle: 'Comprovante de recebimento de pagamento',
    orderCode: escapeHtml(order?.code ?? ''),
    customerName: escapeHtml(c?.name ?? '—'),
    issuedAt: formatDateTime(
      payment.updatedAt ?? payment.createdAt ?? new Date(),
    ),
    paymentRows: rows,
    discount: discStr,
    totalDue: formatBRL(payment.totalPayable),
    totalPaid: formatBRL(payment.totalPaid),
  };
}

export function buildInstallmentReceiptView(
  installment: AccountsReceivableInfo,
  orderCode: string,
  storeName: string,
  storeLogoUrl: string | null | undefined,
  customerName: string,
): InstallmentReceiptView {
  const statusMap: Record<string, string> = {
    pending: 'Pendente',
    paid: 'Pago',
    overdue: 'Vencido',
  };

  return {
    brandName: escapeHtml(storeName ?? 'Loja'),
    storeLogoUrl: storeLogoUrl ?? null,
    subtitle: 'Comprovante de recebimento de parcela',
    orderCode: escapeHtml(orderCode),
    customerName: escapeHtml(customerName ?? '—'),
    issuedAt: formatDateTime(installment.paymentDate ?? new Date()),
    installmentNumber: `${installment.installment}`,
    installmentAmount: formatBRL(installment.amount),
    dueDate: formatDateTime(installment.dueDate),
    paymentDate: installment.paymentDate
      ? formatDateTime(installment.paymentDate)
      : '—',
    penaltyFee: formatBRL(installment.penaltyFee),
    interestFee: formatBRL(installment.interestFee),
    totalAmount: formatBRL(installment.totalAmount),
    status: statusMap[installment.status] ?? installment.status,
  };
}

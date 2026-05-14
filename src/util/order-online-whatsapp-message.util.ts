import { Customer } from '@/customers/entities/customer.entity';
import { OrderItem } from '@/order-items/entities/order-item.entity';
import { Order } from '@/orders/entities/order.entity';
import { OrderFulfillment } from '@/types/enums/order.enum';
import { formatBRL } from '@/documents/mappers/format-brl';
import {
  digitsOnly,
  formatCepDisplay,
  formatPhoneDisplay,
  formatWhatsappDisplay,
} from '@/util/brazil-contact.util';

const CATALOG_PRICE_ON_REQUEST = 'Sob consulta';

function formatCatalogLineTotal(
  unitPrice: number,
  quantity: number,
  showPriceInCatalog: boolean | undefined,
): string {
  if (showPriceInCatalog === false) return CATALOG_PRICE_ON_REQUEST;
  return formatBRL(unitPrice * quantity);
}

export type BuildOnlineOrderWhatsappParams = {
  order: Order;
  items: OrderItem[];
  customer: Customer;
  paymentLabel: string;
  cartHidesAnyPrice: boolean;
};

export function buildOnlineOrderWhatsappMessage(params: BuildOnlineOrderWhatsappParams): string {
  const { order, items, customer, paymentLabel, cartHidesAnyPrice } = params;
  const sep = '---------------------';
  const lines: string[] = [sep, '*Novo Pedido*', sep, ''];

  for (const it of items) {
    const product = it.product;
    const variantLabel = it.variant?.name?.trim() || '—';
    lines.push(`*${product.name}*`);
    lines.push(`*Tipo:* ${variantLabel}`);
    lines.push(`*Quantidade:* ${it.quantity}`);
    lines.push(
      `*Valor:* ${formatCatalogLineTotal(
        Number(it.unitPrice),
        it.quantity,
        product.showPriceInCatalog,
      )}`,
    );
    lines.push('');
  }

  const taxaEntrega =
    order.fulfillment === OrderFulfillment.DELIVERY ? formatBRL(Number(order.deliveryFee ?? 0)) : 'R$ 0,00';
  lines.push(`*Taxa de Entrega:* ${taxaEntrega}`);
  lines.push(
    `*Valor total:* ${cartHidesAnyPrice ? CATALOG_PRICE_ON_REQUEST : formatBRL(Number(order.total))}`,
  );
  lines.push(`*Pagamento:* ${paymentLabel}`);
  lines.push('');
  lines.push('*Endereço para entrega:*');
  if (order.fulfillment === OrderFulfillment.PICKUP) {
    lines.push('Retirada');
  } else {
    const parts = [
      customer.address?.trim(),
      customer.neighborhood?.trim(),
      customer.city?.trim(),
      customer.state?.trim() ? customer.state.trim().toUpperCase() : '',
      customer.zipCode ? formatCepDisplay(customer.zipCode) : '',
    ].filter((x) => x?.length);
    lines.push(parts.length ? parts.join(', ') : '—');
  }
  lines.push('');
  lines.push(`*Cliente:* ${customer.name}`);
  const phoneDigits = digitsOnly(customer.phone ?? '');
  lines.push(`*Telefone:* ${formatPhoneDisplay(phoneDigits)}`);
  if (!customer.phoneIsWhatsapp && customer.whatsapp?.trim()) {
    const wa = digitsOnly(customer.whatsapp);
    if (wa.length >= 10) {
      lines.push(`*WhatsApp:* ${formatWhatsappDisplay(wa)}`);
    }
  }

  return lines.join('\n');
}

export function isStoreEvolutionWhatsappRelayReady(params: {
  evolutionInstanceId: string | null | undefined;
  evolutionInstanceStatus: string | null | undefined;
  storeWhatsAppNumber: string | null | undefined;
}): boolean {
  const instanceConfigured = params.evolutionInstanceId?.trim();
  const connected = params.evolutionInstanceStatus === 'open';
  const destDigits = digitsOnly(params.storeWhatsAppNumber ?? '');
  return !!(instanceConfigured && connected && destDigits.length >= 10);
}

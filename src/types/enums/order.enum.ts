export enum OrderStatus {
    PENDING = 'pending',
    CONFIRMED = 'confirmed',
    PREPARING = 'preparing',
    DELIVERED = 'delivered',
    FINALIZED = 'finalized',
    CANCELLED = 'cancelled'
}

export enum OrderChannel {
    ONLINE = 'online',
    PDV = 'pdv'
}

/** Retirada na loja (padrão) ou entrega com frete quando a loja oferece. */
export enum OrderFulfillment {
    PICKUP = 'pickup',
    DELIVERY = 'delivery',
}
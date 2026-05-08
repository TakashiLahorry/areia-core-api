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
import { Store } from "@/stores/entities/store.entity";
import { User } from "@/users/entities/user.entity";
import { Repository } from "typeorm";
import { Order } from "@/orders/entities/order.entity";

export async function generateUniqueStoreSlug(storeRepository: Repository<Store>, storeName: string): Promise<string> {
    const baseSlug = slugify(storeName);
    let candidate = baseSlug;
    let suffix = 1;

    do {
        candidate = `${baseSlug}-${suffix}`;
        suffix++;
    } while (await storeRepository.findOne({ where: { slug: candidate } }));

    return candidate;
}

export async function generateUniqueAccessCode(
    userRepository: Repository<User>,
    length: number = 6
): Promise<string> {
    let code: string;

    do {
        code = generateCode(length);
    } while (await userRepository.findOne({ where: { accessCode: code } }));

    return code;
}

export async function generateUniqueOrderCode(
    orderRepository: Repository<Order>,
    length: number = 6
): Promise<string> {
    let code: string;
    const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");

    do {
        code = `ORD-${dateTag}-${generateCode(length)}`;
    } while (await orderRepository.findOne({ where: { code } }));

    return code;
}

export function slugify(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
}

export function generateCode(length: number): string {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let result = "";

    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return result;
}

export function onlyNumbers(value: string): string {
    return value.replace(/\D/g, "");
}
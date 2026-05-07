import { Store } from "@/stores/entities/store.entity";
import { User } from "@/users/entities/user.entity";
import { Repository } from "typeorm";
import { Order } from "@/orders/entities/order.entity";
import { Product } from "@/products/entities/product.entity";
import { ProductVariant } from "@/product-variants/entities/product-variant.entity";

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

export async function generateUniqueBarCode(
    productRepository?: Repository<Product>,
    variantRepository?: Repository<ProductVariant>
): Promise<string> {
    let barCode: string;
    const timestamp = Date.now().toString().slice(-8);
    let attempt = 0;
    const maxAttempts = 10;

    do {
        const random = Math.random().toString(36).substring(2, 7).toUpperCase();
        barCode = `${timestamp}${random}`;
        attempt++;

        if (productRepository) {
            const existsInProducts = await productRepository.findOne({ where: { barCode } });
            if (existsInProducts) continue;
        }

        if (variantRepository) {
            const existsInVariants = await variantRepository.findOne({ where: { barCode } });
            if (existsInVariants) continue;
        }

        break;
    } while (attempt < maxAttempts);

    return barCode;
}

export const onlyDigits = (value: string) => value.replace(/\D/g, "").slice(0, 14);

export const formatCpfCnpj = (value: string) => {
    const digits = onlyDigits(value);
    if (digits.length <= 11) {
        return digits
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d)/, "$1.$2")
            .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    }
    return digits
        .replace(/^(\d{2})(\d)/, "$1.$2")
        .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
        .replace(/\.(\d{3})(\d)/, ".$1/$2")
        .replace(/(\d{4})(\d)/, "$1-$2");
};

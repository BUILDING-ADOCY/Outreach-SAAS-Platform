import { ProductVariant } from '../../menu/entities/product-variant.entity';
import { Product } from '../../menu/entities/product.entity';
import { Order } from './order.entity';
export declare class OrderItem {
    id: string;
    orderId: string;
    order: Order;
    productId: string;
    product: Product;
    productVariantId: string | null;
    productVariant: ProductVariant | null;
    productNameSnapshot: string;
    variantNameSnapshot: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    createdAt: Date;
    updatedAt: Date;
}

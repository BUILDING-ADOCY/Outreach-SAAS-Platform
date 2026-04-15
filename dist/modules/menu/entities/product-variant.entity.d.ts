import { Product } from './product.entity';
export declare class ProductVariant {
    id: string;
    productId: string;
    product: Product;
    name: string;
    price: number;
    sku: string | null;
    isDefault: boolean;
    stockQuantity: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

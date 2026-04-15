import { Bakery } from '../../bakery/entities/bakery.entity';
import { Category } from './category.entity';
import { ProductVariant } from './product-variant.entity';
export declare class Product {
    id: string;
    bakeryId: string;
    bakery: Bakery;
    categoryId: string;
    category: Category;
    name: string;
    slug: string;
    description: string | null;
    price: number;
    compareAtPrice: number | null;
    sku: string | null;
    isAvailable: boolean;
    isFeatured: boolean;
    imageUrl: string | null;
    preparationTimeMinutes: number;
    variants: ProductVariant[];
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

import { CreateProductVariantDto } from './create-product-variant.dto';
export declare class CreateProductDto {
    categoryId: string;
    name: string;
    slug?: string;
    description?: string;
    price: number;
    compareAtPrice?: number;
    sku?: string;
    isAvailable?: boolean;
    isFeatured?: boolean;
    imageUrl?: string;
    preparationTimeMinutes?: number;
    variants?: CreateProductVariantDto[];
}

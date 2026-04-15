import { Bakery } from '../../bakery/entities/bakery.entity';
import { Product } from './product.entity';
export declare class Category {
    id: string;
    bakeryId: string;
    bakery: Bakery;
    name: string;
    description: string | null;
    isActive: boolean;
    sortOrder: number;
    products: Product[];
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

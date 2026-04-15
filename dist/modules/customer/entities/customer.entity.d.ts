import { Bakery } from '../../bakery/entities/bakery.entity';
import { Order } from '../../order/entities/order.entity';
export declare class Customer {
    id: string;
    bakeryId: string;
    bakery: Bakery;
    name: string;
    email: string | null;
    phone: string | null;
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    postalCode: string | null;
    notes: string | null;
    orders: Order[];
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
}

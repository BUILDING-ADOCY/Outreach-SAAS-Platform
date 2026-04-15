import { DeliveryType } from '../../../common/enums/delivery-type.enum';
export declare class CreateOrderItemDto {
    productId: string;
    productVariantId?: string;
    quantity: number;
}
export declare class CreateOrderDto {
    customerId?: string;
    items: CreateOrderItemDto[];
    notes?: string;
    deliveryType: DeliveryType;
    deliveryFee?: number;
    discountAmount?: number;
}

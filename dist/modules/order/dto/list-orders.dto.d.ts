import { OrderStatus } from '../../../common/enums/order-status.enum';
import { PaymentStatus } from '../../../common/enums/payment-status.enum';
export declare class ListOrdersDto {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    customerId?: string;
    orderNumber?: string;
    dateFrom?: string;
    dateTo?: string;
}

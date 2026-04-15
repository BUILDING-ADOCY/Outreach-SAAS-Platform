import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
import { Bakery } from './bakery.entity';
export declare class BakerySettings {
    id: string;
    bakeryId: string;
    bakery: Bakery;
    currency: string;
    timezone: string;
    orderPrefix: string;
    allowOnlineOrders: boolean;
    allowCashOnDelivery: boolean;
    defaultPaymentProvider: PaymentProvider;
    taxRate: number;
    createdAt: Date;
    updatedAt: Date;
}

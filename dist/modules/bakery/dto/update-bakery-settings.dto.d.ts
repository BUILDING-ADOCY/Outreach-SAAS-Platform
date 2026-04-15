import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
export declare class UpdateBakerySettingsDto {
    currency?: string;
    timezone?: string;
    orderPrefix?: string;
    allowOnlineOrders?: boolean;
    allowCashOnDelivery?: boolean;
    defaultPaymentProvider?: PaymentProvider;
    taxRate?: number;
}

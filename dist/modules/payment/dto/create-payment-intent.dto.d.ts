import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
export declare class CreatePaymentIntentDto {
    orderId: string;
    provider: PaymentProvider;
    metadata?: Record<string, unknown>;
}

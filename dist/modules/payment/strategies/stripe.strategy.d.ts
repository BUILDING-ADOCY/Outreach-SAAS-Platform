import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
import { PaymentIntentInput, PaymentIntentResult, PaymentRefundInput, PaymentRefundResult, PaymentStrategy, PaymentVerificationInput, PaymentVerificationResult } from './payment-strategy.interface';
export declare class StripeStrategy implements PaymentStrategy {
    readonly provider = PaymentProvider.STRIPE;
    createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
    verifyPayment(input: PaymentVerificationInput): Promise<PaymentVerificationResult>;
    refundPayment(input: PaymentRefundInput): Promise<PaymentRefundResult>;
}

import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
import { PaymentIntentInput, PaymentIntentResult, PaymentRefundInput, PaymentRefundResult, PaymentStrategy, PaymentVerificationInput, PaymentVerificationResult } from './payment-strategy.interface';
export declare class RazorpayStrategy implements PaymentStrategy {
    readonly provider = PaymentProvider.RAZORPAY;
    createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
    verifyPayment(input: PaymentVerificationInput): Promise<PaymentVerificationResult>;
    refundPayment(input: PaymentRefundInput): Promise<PaymentRefundResult>;
}

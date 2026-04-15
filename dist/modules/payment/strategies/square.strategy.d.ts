import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
import { PaymentIntentInput, PaymentIntentResult, PaymentRefundInput, PaymentRefundResult, PaymentStrategy, PaymentVerificationInput, PaymentVerificationResult } from './payment-strategy.interface';
export declare class SquareStrategy implements PaymentStrategy {
    readonly provider = PaymentProvider.SQUARE;
    createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
    verifyPayment(input: PaymentVerificationInput): Promise<PaymentVerificationResult>;
    refundPayment(input: PaymentRefundInput): Promise<PaymentRefundResult>;
}

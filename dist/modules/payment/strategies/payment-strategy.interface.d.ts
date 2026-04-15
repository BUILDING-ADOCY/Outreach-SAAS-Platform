import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
import { PaymentStatus } from '../../../common/enums/payment-status.enum';
export interface PaymentIntentInput {
    orderId: string;
    amount: number;
    currency: string;
    metadata?: Record<string, unknown>;
}
export interface PaymentIntentResult {
    providerPaymentId: string;
    clientSecret: string;
    status: PaymentStatus;
    metadata?: Record<string, unknown>;
}
export interface PaymentVerificationInput {
    providerPaymentId: string;
    amount: number;
    successful?: boolean;
    metadata?: Record<string, unknown>;
}
export interface PaymentVerificationResult {
    verified: boolean;
    status: PaymentStatus;
    paidAt?: Date;
    metadata?: Record<string, unknown>;
}
export interface PaymentRefundInput {
    providerPaymentId: string;
    amount: number;
    reason?: string;
    metadata?: Record<string, unknown>;
}
export interface PaymentRefundResult {
    status: PaymentStatus;
    refundedAt?: Date;
    metadata?: Record<string, unknown>;
}
export interface PaymentStrategy {
    readonly provider: PaymentProvider;
    createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult>;
    verifyPayment(input: PaymentVerificationInput): Promise<PaymentVerificationResult>;
    refundPayment(input: PaymentRefundInput): Promise<PaymentRefundResult>;
}

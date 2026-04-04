import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PaymentProvider } from '../../../common/enums/payment-provider.enum';
import { PaymentStatus } from '../../../common/enums/payment-status.enum';
import {
  PaymentIntentInput,
  PaymentIntentResult,
  PaymentRefundInput,
  PaymentRefundResult,
  PaymentStrategy,
  PaymentVerificationInput,
  PaymentVerificationResult,
} from './payment-strategy.interface';

@Injectable()
export class StripeStrategy implements PaymentStrategy {
  readonly provider = PaymentProvider.STRIPE;

  createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const providerPaymentId = `pi_${randomUUID().replace(/-/g, '').slice(0, 24)}`;

    return Promise.resolve({
      providerPaymentId,
      clientSecret: `stripe_secret_${providerPaymentId}`,
      status: PaymentStatus.PENDING,
      metadata: {
        gateway: 'stripe',
        orderId: input.orderId,
      },
    });
  }

  verifyPayment(
    input: PaymentVerificationInput,
  ): Promise<PaymentVerificationResult> {
    const verified =
      input.successful ?? input.providerPaymentId.startsWith('pi_');

    return Promise.resolve({
      verified,
      status: verified ? PaymentStatus.PAID : PaymentStatus.FAILED,
      paidAt: verified ? new Date() : undefined,
      metadata: {
        gateway: 'stripe',
      },
    });
  }

  refundPayment(input: PaymentRefundInput): Promise<PaymentRefundResult> {
    return Promise.resolve({
      status: PaymentStatus.REFUNDED,
      refundedAt: new Date(),
      metadata: {
        gateway: 'stripe',
        amount: input.amount,
        reason: input.reason ?? null,
      },
    });
  }
}

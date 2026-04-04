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
export class SquareStrategy implements PaymentStrategy {
  readonly provider = PaymentProvider.SQUARE;

  createPaymentIntent(input: PaymentIntentInput): Promise<PaymentIntentResult> {
    const providerPaymentId = `sq_${randomUUID().replace(/-/g, '').slice(0, 24)}`;

    return Promise.resolve({
      providerPaymentId,
      clientSecret: `square_secret_${providerPaymentId}`,
      status: PaymentStatus.PENDING,
      metadata: {
        gateway: 'square',
        orderId: input.orderId,
      },
    });
  }

  verifyPayment(
    input: PaymentVerificationInput,
  ): Promise<PaymentVerificationResult> {
    const verified =
      input.successful ?? input.providerPaymentId.startsWith('sq_');

    return Promise.resolve({
      verified,
      status: verified ? PaymentStatus.PAID : PaymentStatus.FAILED,
      paidAt: verified ? new Date() : undefined,
      metadata: {
        gateway: 'square',
      },
    });
  }

  refundPayment(input: PaymentRefundInput): Promise<PaymentRefundResult> {
    return Promise.resolve({
      status: PaymentStatus.REFUNDED,
      refundedAt: new Date(),
      metadata: {
        gateway: 'square',
        amount: input.amount,
        reason: input.reason ?? null,
      },
    });
  }
}

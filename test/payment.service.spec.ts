import { createHmac } from 'crypto';
import { BadRequestException } from '@nestjs/common';
import { PaymentProvider } from '../src/common/enums/payment-provider.enum';
import { PaymentService } from '../src/modules/payment/payment.service';

function passthrough<T>(input: T): T {
  return input;
}

describe('PaymentService', () => {
  const paymentRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(<T>(input: T): T => passthrough(input)),
    createQueryBuilder: jest.fn(),
  };
  const refundRepository = {
    save: jest.fn(),
    create: jest.fn(<T>(input: T): T => passthrough(input)),
  };
  const paymentWebhookEventRepository = {
    findOne: jest.fn(),
    save: jest.fn(<T>(input: T): Promise<T> => Promise.resolve(input)),
    create: jest.fn(<T>(input: T): T => passthrough(input)),
  };
  const orderRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };
  const bakerySettingsRepository = {
    findOne: jest.fn(),
  };
  const configService = {
    get: jest.fn((key: string, fallback?: unknown) => {
      if (key === 'app.payments.stripeWebhookSecret') {
        return 'whsec_test_secret';
      }

      return fallback;
    }),
  };
  const auditService = {
    record: jest.fn(),
  };
  const observabilityService = {
    trace: jest.fn(
      async (
        _name: string,
        _attributes: Record<string, string | number | boolean>,
        callback: () => Promise<unknown>,
      ) => callback(),
    ),
    recordWebhook: jest.fn(),
  };
  const stripeStrategy = {
    provider: PaymentProvider.STRIPE,
    createPaymentIntent: jest.fn(),
    verifyPayment: jest.fn(),
    refundPayment: jest.fn(),
  };
  const squareStrategy = {
    provider: PaymentProvider.SQUARE,
    createPaymentIntent: jest.fn(),
    verifyPayment: jest.fn(),
    refundPayment: jest.fn(),
  };
  const razorpayStrategy = {
    provider: PaymentProvider.RAZORPAY,
    createPaymentIntent: jest.fn(),
    verifyPayment: jest.fn(),
    refundPayment: jest.fn(),
  };
  const dataSource = {
    transaction: jest.fn(),
  };

  const service = new PaymentService(
    dataSource as never,
    paymentRepository as never,
    refundRepository as never,
    paymentWebhookEventRepository as never,
    orderRepository as never,
    bakerySettingsRepository as never,
    configService as never,
    auditService as never,
    observabilityService as never,
    stripeStrategy as never,
    squareStrategy as never,
    razorpayStrategy as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns a replay response for an already processed stripe webhook event', async () => {
    const rawBody = Buffer.from(
      JSON.stringify({
        id: 'evt_123',
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_test',
          },
        },
      }),
      'utf8',
    );
    const signature = buildStripeSignature(rawBody, 'whsec_test_secret');

    paymentWebhookEventRepository.findOne.mockResolvedValue({
      id: 'webhook_1',
      provider: PaymentProvider.STRIPE,
      externalEventId: 'evt_123',
      processingStatus: 'PROCESSED',
    });

    const result = await service.processStripeWebhook({
      signature,
      rawBody,
      payload: JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>,
      correlationId: 'corr_1',
    });

    expect(result).toEqual({
      replayed: true,
      eventId: 'evt_123',
      eventType: 'payment_intent.succeeded',
    });
    expect(observabilityService.recordWebhook).toHaveBeenCalledWith(
      PaymentProvider.STRIPE,
      'payment_intent.succeeded',
      'replayed',
    );
  });

  it('rejects a stripe webhook when the signature is invalid', async () => {
    const rawBody = Buffer.from(
      JSON.stringify({
        id: 'evt_invalid',
        type: 'payment_intent.succeeded',
        data: {
          object: {
            id: 'pi_invalid',
          },
        },
      }),
      'utf8',
    );

    await expect(
      service.processStripeWebhook({
        signature: 't=1,v1=invalid',
        rawBody,
        payload: JSON.parse(rawBody.toString('utf8')) as Record<
          string,
          unknown
        >,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

function buildStripeSignature(rawBody: Buffer, secret: string): string {
  const timestamp = Math.floor(Date.now() / 1000);
  const payload = `${timestamp}.${rawBody.toString('utf8')}`;
  const signature = createHmac('sha256', secret).update(payload).digest('hex');

  return `t=${timestamp},v1=${signature}`;
}

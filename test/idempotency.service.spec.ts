import { ConflictException } from '@nestjs/common';
import { IdempotencyService } from '../src/modules/idempotency/idempotency.service';
import { IdempotencyKeyRecord } from '../src/modules/idempotency/entities/idempotency-key.entity';

describe('IdempotencyService', () => {
  let store: IdempotencyKeyRecord[];

  const repository = {
    findOne: jest.fn(
      ({
        where,
      }: {
        where: Partial<IdempotencyKeyRecord>;
      }): Promise<IdempotencyKeyRecord | null> =>
        Promise.resolve(
          store.find(
            (record) =>
              record.id === where.id ||
              (record.scope === where.scope &&
                record.idempotencyKey === where.idempotencyKey),
          ) ?? null,
        ),
    ),
    create: jest.fn(
      (input: Partial<IdempotencyKeyRecord>): IdempotencyKeyRecord =>
        ({
          id: `idem_${store.length + 1}`,
          bakeryId: input.bakeryId ?? null,
          actorIdentityUserId: input.actorIdentityUserId ?? null,
          scope: input.scope ?? '',
          idempotencyKey: input.idempotencyKey ?? '',
          requestHash: input.requestHash ?? '',
          requestMethod: input.requestMethod ?? 'POST',
          requestPath: input.requestPath ?? '/orders',
          status: input.status ?? 'IN_PROGRESS',
          responseStatusCode: input.responseStatusCode ?? null,
          responseBody: input.responseBody ?? null,
          errorBody: input.errorBody ?? null,
          completedAt: input.completedAt ?? null,
          expiresAt: input.expiresAt ?? new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        }) as IdempotencyKeyRecord,
    ),
    save: jest.fn(
      (record: IdempotencyKeyRecord): Promise<IdempotencyKeyRecord> => {
        const existingIndex = store.findIndex((item) => item.id === record.id);
        if (existingIndex >= 0) {
          store[existingIndex] = { ...store[existingIndex], ...record };
          return Promise.resolve(store[existingIndex]);
        }

        store.push(record);
        return Promise.resolve(record);
      },
    ),
  };

  const configService = {
    get: jest.fn((_key: string, fallback?: unknown) => fallback ?? 24),
  };

  const service = new IdempotencyService(
    repository as never,
    configService as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    store = [];
  });

  it('replays a completed identical request', async () => {
    const started = await service.begin({
      scope: 'orders:create:bakery_1',
      idempotencyKey: 'idem_123',
      bakeryId: 'bakery_1',
      actorIdentityUserId: 'user_1',
      requestMethod: 'POST',
      requestPath: '/orders',
      requestBody: { orderId: 'ord_1' },
    });

    expect(started.state).toBe('started');

    await service.completeSuccess(started.record.id, {
      message: 'Order created successfully',
    });

    const replayed = await service.begin({
      scope: 'orders:create:bakery_1',
      idempotencyKey: 'idem_123',
      bakeryId: 'bakery_1',
      actorIdentityUserId: 'user_1',
      requestMethod: 'POST',
      requestPath: '/orders',
      requestBody: { orderId: 'ord_1' },
    });

    expect(replayed.state).toBe('replayed');
    expect(replayed.record.responseBody).toEqual({
      message: 'Order created successfully',
    });
  });

  it('rejects a reused key for a different payload', async () => {
    await service.begin({
      scope: 'payments:refund:bakery_1',
      idempotencyKey: 'idem_refund',
      bakeryId: 'bakery_1',
      actorIdentityUserId: 'user_1',
      requestMethod: 'POST',
      requestPath: '/payments/refund',
      requestBody: { paymentId: 'pay_1', amount: 10 },
    });

    await expect(
      service.begin({
        scope: 'payments:refund:bakery_1',
        idempotencyKey: 'idem_refund',
        bakeryId: 'bakery_1',
        actorIdentityUserId: 'user_1',
        requestMethod: 'POST',
        requestPath: '/payments/refund',
        requestBody: { paymentId: 'pay_1', amount: 20 },
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

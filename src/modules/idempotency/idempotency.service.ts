import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import {
  IdempotencyKeyRecord,
  IdempotencyRecordStatus,
} from './entities/idempotency-key.entity';

export interface BeginIdempotentRequestInput {
  scope: string;
  idempotencyKey: string;
  bakeryId?: string | null;
  actorIdentityUserId?: string | null;
  requestMethod: string;
  requestPath: string;
  requestBody?: unknown;
  requestQuery?: unknown;
  requestParams?: unknown;
}

type BeginResult =
  | {
      state: 'started';
      record: IdempotencyKeyRecord;
    }
  | {
      state: 'replayed';
      record: IdempotencyKeyRecord;
    };

function stableSerialize(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(
      ([left], [right]) => left.localeCompare(right),
    );

    return `{${entries
      .map(
        ([key, nestedValue]) =>
          `${JSON.stringify(key)}:${stableSerialize(nestedValue)}`,
      )
      .join(',')}}`;
  }

  return JSON.stringify(value);
}

@Injectable()
export class IdempotencyService {
  constructor(
    @InjectRepository(IdempotencyKeyRecord)
    private readonly idempotencyRepository: Repository<IdempotencyKeyRecord>,
    private readonly configService: ConfigService,
  ) {}

  async begin(input: BeginIdempotentRequestInput): Promise<BeginResult> {
    const requestHash = this.hashRequest(input);
    const existing = await this.idempotencyRepository.findOne({
      where: {
        scope: input.scope,
        idempotencyKey: input.idempotencyKey,
      },
    });

    if (existing) {
      this.assertSameRequest(existing, requestHash);

      if (existing.status === 'COMPLETED' && existing.responseBody) {
        return {
          state: 'replayed',
          record: existing,
        };
      }

      if (existing.status === 'IN_PROGRESS') {
        throw new ConflictException(
          'Another request with the same Idempotency-Key is already in progress',
        );
      }

      existing.status = 'IN_PROGRESS';
      existing.errorBody = null;
      existing.responseBody = null;
      existing.responseStatusCode = null;
      existing.completedAt = null;
      existing.requestMethod = input.requestMethod;
      existing.requestPath = input.requestPath;
      await this.idempotencyRepository.save(existing);

      return {
        state: 'started',
        record: existing,
      };
    }

    const expiresAt = new Date();
    expiresAt.setHours(
      expiresAt.getHours() +
        this.configService.get<number>('app.idempotencyTtlHours', 24),
    );

    const record = this.idempotencyRepository.create({
      bakeryId: input.bakeryId ?? null,
      actorIdentityUserId: input.actorIdentityUserId ?? null,
      scope: input.scope,
      idempotencyKey: input.idempotencyKey,
      requestHash,
      requestMethod: input.requestMethod,
      requestPath: input.requestPath,
      status: 'IN_PROGRESS',
      expiresAt,
    });

    try {
      const saved = await this.idempotencyRepository.save(record);
      return {
        state: 'started',
        record: saved,
      };
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as unknown as { driverError?: { code?: string } }).driverError
          ?.code === '23505'
      ) {
        throw new ConflictException(
          'A conflicting request with the same Idempotency-Key already exists',
        );
      }

      throw new InternalServerErrorException(
        'Unable to persist idempotency state',
      );
    }
  }

  async completeSuccess(
    recordId: string,
    responseBody: Record<string, unknown>,
    responseStatusCode = 200,
  ): Promise<void> {
    await this.updateRecord(recordId, 'COMPLETED', {
      responseBody,
      responseStatusCode,
      errorBody: null,
    });
  }

  async completeFailure(
    recordId: string,
    errorBody: Record<string, unknown>,
    responseStatusCode = 500,
  ): Promise<void> {
    await this.updateRecord(recordId, 'FAILED', {
      errorBody,
      responseStatusCode,
    });
  }

  private async updateRecord(
    recordId: string,
    status: IdempotencyRecordStatus,
    values: {
      responseBody?: Record<string, unknown> | null;
      errorBody?: Record<string, unknown> | null;
      responseStatusCode?: number | null;
    },
  ): Promise<void> {
    const record = await this.idempotencyRepository.findOne({
      where: { id: recordId },
    });

    if (!record) {
      return;
    }

    record.status = status;
    record.responseBody = values.responseBody ?? null;
    record.errorBody = values.errorBody ?? null;
    record.responseStatusCode = values.responseStatusCode ?? null;
    record.completedAt = new Date();
    await this.idempotencyRepository.save(record);
  }

  private assertSameRequest(
    record: IdempotencyKeyRecord,
    requestHash: string,
  ): void {
    if (record.requestHash !== requestHash) {
      throw new ConflictException(
        'The supplied Idempotency-Key has already been used for a different request payload',
      );
    }
  }

  private hashRequest(input: BeginIdempotentRequestInput): string {
    return createHash('sha256')
      .update(
        stableSerialize({
          method: input.requestMethod.toUpperCase(),
          path: input.requestPath,
          body: input.requestBody ?? null,
          query: input.requestQuery ?? null,
          params: input.requestParams ?? null,
        }),
      )
      .digest('hex');
  }
}

import { applyDecorators, SetMetadata, UseInterceptors } from '@nestjs/common';
import { ApiHeader } from '@nestjs/swagger';
import { IDEMPOTENCY_KEY_HEADER } from '../constants/request.constants';
import { IdempotencyInterceptor } from '../../modules/idempotency/idempotency.interceptor';

export const IDEMPOTENT_OPERATION_KEY = 'idempotent:operation';

export interface IdempotentOperationOptions {
  scope: string;
  required?: boolean;
}

export const Idempotent = (options: IdempotentOperationOptions) =>
  applyDecorators(
    SetMetadata(IDEMPOTENT_OPERATION_KEY, options),
    UseInterceptors(IdempotencyInterceptor),
    ApiHeader({
      name: IDEMPOTENCY_KEY_HEADER,
      required: options.required ?? true,
      description:
        'Deduplicates retried create or mutation requests for the same tenant and route scope.',
    }),
  );

import {
  BadRequestException,
  CallHandler,
  ConflictException,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, from, of, throwError } from 'rxjs';
import { catchError, mergeMap } from 'rxjs/operators';
import {
  IDEMPOTENT_OPERATION_KEY,
  IdempotentOperationOptions,
} from '../../common/decorators/idempotent.decorator';
import {
  IDEMPOTENCY_KEY_HEADER,
  IDEMPOTENCY_REPLAY_HEADER,
} from '../../common/constants/request.constants';
import { AuthenticatedRequest } from '../../common/interfaces/authenticated-request.interface';
import { IdempotencyService } from './idempotency.service';
import { ObservabilityService } from '../observability/observability.service';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly idempotencyService: IdempotencyService,
    private readonly observabilityService: ObservabilityService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const options =
      this.reflector.getAllAndOverride<IdempotentOperationOptions>(
        IDEMPOTENT_OPERATION_KEY,
        [context.getHandler(), context.getClass()],
      );

    if (!options) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<
      AuthenticatedRequest & {
        headers: Record<string, string | string[] | undefined>;
        params?: Record<string, string>;
      }
    >();
    const response = context.switchToHttp().getResponse<{
      setHeader(name: string, value: string): void;
      status(code: number): void;
    }>();

    const rawHeader = request.headers[IDEMPOTENCY_KEY_HEADER];
    const idempotencyKey =
      typeof rawHeader === 'string'
        ? rawHeader.trim()
        : Array.isArray(rawHeader)
          ? rawHeader[0]?.trim()
          : '';

    if (!idempotencyKey) {
      throw new BadRequestException(
        `Header "${IDEMPOTENCY_KEY_HEADER}" is required for this endpoint`,
      );
    }

    const scope = this.resolveScope(options.scope, request);

    return from(
      this.idempotencyService.begin({
        scope,
        idempotencyKey,
        bakeryId: request.user?.bakeryId ?? null,
        actorIdentityUserId: request.user?.identityUserId ?? null,
        requestMethod: request.method,
        requestPath: request.url,
        requestBody: request.body,
        requestQuery: request.query,
        requestParams: request.params,
      }),
    ).pipe(
      mergeMap((result) => {
        if (result.state === 'replayed') {
          this.observabilityService.recordIdempotency(
            options.scope,
            'replayed',
          );
          response.setHeader(IDEMPOTENCY_REPLAY_HEADER, 'true');
          if (result.record.responseStatusCode) {
            response.status(result.record.responseStatusCode);
          }

          return of(result.record.responseBody ?? {});
        }

        return next.handle().pipe(
          mergeMap((payload) =>
            from(
              this.idempotencyService.completeSuccess(
                result.record.id,
                (payload ?? {}) as Record<string, unknown>,
              ),
            ).pipe(
              mergeMap(() => {
                this.observabilityService.recordIdempotency(
                  options.scope,
                  'started',
                );
                return of(payload);
              }),
            ),
          ),
          catchError((error: unknown) =>
            from(
              this.idempotencyService.completeFailure(result.record.id, {
                message:
                  error instanceof Error ? error.message : 'Request failed',
              }),
            ).pipe(
              mergeMap(() => {
                this.observabilityService.recordIdempotency(
                  options.scope,
                  'failed',
                );
                if (error instanceof ConflictException) {
                  return throwError(() => error);
                }

                return throwError(() => error);
              }),
            ),
          ),
        );
      }),
    );
  }

  private resolveScope(
    baseScope: string,
    request: AuthenticatedRequest & { params?: Record<string, string> },
  ): string {
    const tenantPart =
      request.user?.bakeryId ??
      request.params?.slug ??
      request.params?.bakeryId ??
      'public';

    return `${baseScope}:${tenantPart}`;
  }
}

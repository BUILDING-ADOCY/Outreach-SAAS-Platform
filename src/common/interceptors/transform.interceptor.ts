import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiResponse } from '../interfaces/api-response.interface';

interface ResponseEnvelope<T> {
  message?: string;
  data: T;
}

const isResponseEnvelope = <T>(value: unknown): value is ResponseEnvelope<T> =>
  typeof value === 'object' &&
  value !== null &&
  'data' in value &&
  Object.prototype.hasOwnProperty.call(value, 'message');

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T | ResponseEnvelope<T>>,
  ): Observable<ApiResponse<T>> {
    return next.handle().pipe(
      map((response) => {
        if (isResponseEnvelope<T>(response)) {
          return {
            success: true,
            message: response.message ?? 'Operation successful',
            data: response.data,
          };
        }

        return {
          success: true,
          message: 'Operation successful',
          data: response,
        };
      }),
    );
  }
}

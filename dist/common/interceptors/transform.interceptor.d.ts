import { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { ApiResponse } from '../interfaces/api-response.interface';
interface ResponseEnvelope<T> {
    message?: string;
    data: T;
}
export declare class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
    intercept(_context: ExecutionContext, next: CallHandler<T | ResponseEnvelope<T>>): Observable<ApiResponse<T>>;
}
export {};

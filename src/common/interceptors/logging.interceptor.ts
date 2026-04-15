import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<{
      method: string;
      originalUrl: string;
      correlationId?: string;
      ip?: string;
      user?: { id?: string };
    }>();
    const response = http.getResponse<{ statusCode?: number }>();
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startedAt;
          this.logger.log(
            JSON.stringify({
              event: 'http_request_completed',
              method: request.method,
              path: request.originalUrl,
              statusCode: response.statusCode ?? 200,
              durationMs: duration,
              correlationId: request.correlationId,
              ip: request.ip,
              userId: request.user?.id ?? null,
            }),
          );
        },
        error: (error: unknown) => {
          const duration = Date.now() - startedAt;
          const statusCode =
            error instanceof HttpException
              ? error.getStatus()
              : (response.statusCode ?? 500);
          this.logger.error(
            JSON.stringify({
              event: 'http_request_failed',
              method: request.method,
              path: request.originalUrl,
              statusCode,
              durationMs: duration,
              correlationId: request.correlationId,
              ip: request.ip,
              userId: request.user?.id ?? null,
              error:
                error instanceof Error
                  ? error.message
                  : 'Unknown request error',
            }),
          );
        },
      }),
    );
  }
}

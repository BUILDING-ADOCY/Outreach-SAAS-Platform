import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ObservabilityService } from './observability.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly observabilityService: ObservabilityService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      method: string;
      route?: { path?: string };
      url: string;
    }>();
    const response = context
      .switchToHttp()
      .getResponse<{ statusCode: number }>();
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.observe(request, response.statusCode, startedAt);
        },
        error: () => {
          this.observe(request, response.statusCode || 500, startedAt);
        },
      }),
    );
  }

  private observe(
    request: {
      method: string;
      route?: { path?: string };
      url: string;
    },
    statusCode: number,
    startedAt: number,
  ) {
    if (request.url.includes('/metrics')) {
      return;
    }

    this.observabilityService.recordHttpRequest({
      method: request.method,
      route: request.route?.path ?? request.url,
      statusCode,
      durationMs: Date.now() - startedAt,
    });
  }
}

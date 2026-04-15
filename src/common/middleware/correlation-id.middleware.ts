import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CORRELATION_ID_HEADER } from '../constants/request.constants';
import {
  HttpRequestLike,
  HttpResponseLike,
} from '../interfaces/http-transport.interface';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(
    request: HttpRequestLike,
    response: HttpResponseLike,
    next: () => void,
  ): void {
    const headerValue = request.headers[CORRELATION_ID_HEADER];
    const correlationId =
      (typeof headerValue === 'string' ? headerValue.trim() : '') ||
      randomUUID();

    request.correlationId = correlationId;
    response.setHeader(CORRELATION_ID_HEADER, correlationId);
    next();
  }
}

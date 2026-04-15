import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import {
  HttpRequestLike,
  HttpResponseLike,
} from '../interfaces/http-transport.interface';

type ExceptionResponseBody =
  | string
  | {
      message?: string | string[];
      errors?: string[];
    };

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<HttpResponseLike>();
    const request = ctx.getRequest<HttpRequestLike>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse: ExceptionResponseBody = isHttpException
      ? exception.getResponse()
      : { message: 'Internal server error' };

    const messageValue =
      typeof exceptionResponse === 'string'
        ? exceptionResponse
        : (exceptionResponse.message ?? 'Request failed');
    const errors =
      typeof exceptionResponse === 'string'
        ? []
        : (exceptionResponse.errors ??
          (Array.isArray(messageValue) ? messageValue : []));
    const message = Array.isArray(messageValue)
      ? messageValue.join(', ')
      : messageValue;

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} correlationId=${request.correlationId ?? 'n/a'}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).json({
      success: false,
      message,
      errors,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}

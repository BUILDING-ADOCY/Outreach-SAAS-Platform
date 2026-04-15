import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CORRELATION_ID_HEADER } from '../../common/constants/request.constants';
import {
  IdentityClientError,
  IdentityServiceUnavailableError,
} from './errors/identity-client.error';

type IdentityHttpRequestOptions = {
  path: string;
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  correlationId?: string;
  retryable?: boolean;
};

type IdentityHttpResponse<T> = {
  data: T;
  cookies: string[];
};

@Injectable()
export class IdentityHttpService {
  constructor(private readonly configService: ConfigService) {}

  async request<T>(
    options: IdentityHttpRequestOptions,
  ): Promise<IdentityHttpResponse<T>> {
    const timeoutMs = this.configService.get<number>(
      'identity.requestTimeoutMs',
      5000,
    );
    const baseUrl = this.configService
      .get<string>('identity.baseUrl', 'http://localhost:4001')
      .replace(/\/$/, '');

    for (
      let attempt = 1;
      attempt <= (options.retryable ? 2 : 1);
      attempt += 1
    ) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(`${baseUrl}${options.path}`, {
          method: options.method ?? 'GET',
          headers: {
            'content-type': 'application/json',
            ...(options.correlationId
              ? { [CORRELATION_ID_HEADER]: options.correlationId }
              : {}),
            ...options.headers,
          },
          body:
            options.body === undefined
              ? undefined
              : JSON.stringify(options.body),
          signal: controller.signal,
        });

        clearTimeout(timeout);
        const contentType = response.headers.get('content-type') ?? '';
        const payload: unknown = contentType.includes('application/json')
          ? await response.json()
          : await response.text();

        if (!response.ok) {
          throw new IdentityClientError(
            `Identity service request failed with status ${response.status}`,
            response.status,
            payload,
          );
        }

        const cookies =
          typeof response.headers.getSetCookie === 'function'
            ? response.headers.getSetCookie()
            : [];

        return {
          data: payload as T,
          cookies,
        };
      } catch (error) {
        clearTimeout(timeout);

        if (error instanceof IdentityClientError) {
          throw error;
        }

        if (attempt === (options.retryable ? 2 : 1)) {
          throw new IdentityServiceUnavailableError();
        }
      }
    }

    throw new IdentityServiceUnavailableError();
  }
}

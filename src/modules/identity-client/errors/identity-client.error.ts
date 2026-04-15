import { HttpException, ServiceUnavailableException } from '@nestjs/common';

function normalizeIdentityError(
  fallbackMessage: string,
  payload?: unknown,
): { message: string; errors: string[] } {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const nestedError =
      record.error && typeof record.error === 'object'
        ? (record.error as Record<string, unknown>)
        : null;
    const candidate = record.message ?? nestedError?.message;

    if (Array.isArray(candidate)) {
      const errors = candidate
        .map((value) => (typeof value === 'string' ? value : String(value)))
        .filter(Boolean);

      return {
        message: errors.join(', ') || fallbackMessage,
        errors,
      };
    }

    if (typeof candidate === 'string') {
      return {
        message: candidate,
        errors: [],
      };
    }
  }

  return {
    message: fallbackMessage,
    errors: [],
  };
}

export class IdentityClientError extends HttpException {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly payload?: unknown,
  ) {
    const normalized = normalizeIdentityError(message, payload);
    super(
      {
        message: normalized.message,
        errors: normalized.errors,
      },
      statusCode,
    );
  }
}

export class IdentityServiceUnavailableError extends ServiceUnavailableException {
  constructor(message = 'Identity service is unavailable') {
    super(message);
  }
}

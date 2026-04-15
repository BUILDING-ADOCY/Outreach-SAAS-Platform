import type { AuthenticatedUser } from './authenticated-request.interface';

export type HttpHeaderValue = string | string[] | undefined;

export interface HttpRequestLike {
  method: string;
  url: string;
  headers: Record<string, HttpHeaderValue>;
  correlationId?: string;
  ip?: string;
  body?: unknown;
  query?: Record<string, unknown>;
  params?: Record<string, string>;
}

export interface AuthenticatedHttpRequest extends HttpRequestLike {
  user?: AuthenticatedUser;
}

export interface HttpResponseLike {
  status(code: number): this;
  json(body: unknown): this;
  setHeader(name: string, value: string): void;
  append(name: string, value: string | string[]): void;
}

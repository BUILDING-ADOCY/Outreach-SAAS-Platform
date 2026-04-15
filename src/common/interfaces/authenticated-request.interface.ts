import { UserRole } from '../enums/user-role.enum';
import type { HttpHeaderValue } from './http-transport.interface';

export interface AuthenticatedUser {
  id: string;
  identityUserId: string;
  identityOrganizationId: string;
  sessionId: string;
  bakeryId: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  name: string;
  role: UserRole;
  roles: UserRole[];
  restricted: boolean;
}

export interface AuthenticatedRequest {
  method: string;
  url: string;
  headers: Record<string, HttpHeaderValue>;
  body?: unknown;
  query?: Record<string, unknown>;
  params?: Record<string, string>;
  correlationId?: string;
  user?: AuthenticatedUser;
}

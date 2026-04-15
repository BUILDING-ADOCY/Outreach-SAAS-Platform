import {
  ForbiddenException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { BakeryGuard } from '../src/common/guards/bakery.guard';
import { UserRole } from '../src/common/enums/user-role.enum';
import type { AuthenticatedRequest } from '../src/common/interfaces/authenticated-request.interface';

function createContext(
  request: Partial<
    AuthenticatedRequest & {
      body?: Record<string, unknown>;
      query: Record<string, unknown>;
      params: Record<string, string>;
    }
  >,
): ExecutionContext {
  return {
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToRpc: () => ({}) as never,
    switchToWs: () => ({}) as never,
    getType: () => 'http',
    getClass: () => undefined as never,
    getHandler: () => undefined as never,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('BakeryGuard', () => {
  const guard = new BakeryGuard();

  it('rejects requests without authenticated context', () => {
    expect(() =>
      guard.canActivate(
        createContext({
          params: {},
          query: {},
        }),
      ),
    ).toThrow(UnauthorizedException);
  });

  it('rejects cross-bakery access attempts for merchant users', () => {
    expect(() =>
      guard.canActivate(
        createContext({
          user: {
            id: 'user_1',
            bakeryId: 'bakery_1',
            role: UserRole.ADMIN,
            roles: [UserRole.ADMIN],
            identityUserId: 'identity_user_1',
            identityOrganizationId: 'org_1',
            sessionId: 'sess_1',
            email: 'admin@oak.test',
            name: 'Admin User',
            restricted: false,
          },
          params: {
            bakeryId: 'bakery_2',
          },
          query: {},
        }),
      ),
    ).toThrow(ForbiddenException);
  });

  it('allows platform admins to cross bakery boundaries intentionally', () => {
    expect(
      guard.canActivate(
        createContext({
          user: {
            id: 'user_1',
            bakeryId: 'bakery_1',
            role: UserRole.PLATFORM_ADMIN,
            roles: [UserRole.PLATFORM_ADMIN],
            identityUserId: 'identity_user_1',
            identityOrganizationId: 'org_1',
            sessionId: 'sess_1',
            email: 'platform@bakestake.test',
            name: 'Platform Admin',
            restricted: false,
          },
          params: {
            bakeryId: 'bakery_2',
          },
          query: {},
        }),
      ),
    ).toBe(true);
  });
});

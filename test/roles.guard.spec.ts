import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../src/common/guards/roles.guard';
import { UserRole } from '../src/common/enums/user-role.enum';
import type { AuthenticatedRequest } from '../src/common/interfaces/authenticated-request.interface';
import { IdentityServiceUnavailableError } from '../src/modules/identity-client/errors/identity-client.error';

function createHttpContext(request: AuthenticatedRequest): ExecutionContext {
  return {
    getArgs: () => [],
    getArgByIndex: () => undefined,
    switchToRpc: () => ({}) as never,
    switchToWs: () => ({}) as never,
    getType: () => 'http',
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = {
    getAllAndOverride: jest.fn(),
  };
  const identityClientService = {
    checkPermission: jest.fn(),
  };

  const guard = new RolesGuard(
    reflector as unknown as Reflector,
    identityClientService as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    reflector.getAllAndOverride.mockReturnValue([UserRole.ADMIN]);
  });

  it('enforces role authorization through the identity service', async () => {
    const request = {
      headers: {},
      user: {
        id: 'user_1',
        identityUserId: 'user_1',
        identityOrganizationId: 'org_1',
        sessionId: 'sess_1',
        bakeryId: 'bakery_1',
        email: 'admin@oak.test',
        name: 'Admin User',
        role: UserRole.ADMIN,
        roles: [UserRole.ADMIN],
        restricted: false,
      },
    } as AuthenticatedRequest;

    identityClientService.checkPermission.mockResolvedValue({
      authorized: false,
      reasons: ['missing_required_role'],
      roles: ['merchant_admin'],
    });

    await expect(
      guard.canActivate(createHttpContext(request)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('falls back to the validated session role snapshot when identity permission checks are temporarily unavailable', async () => {
    const request = {
      headers: {},
      user: {
        id: 'user_1',
        identityUserId: 'user_1',
        identityOrganizationId: 'org_1',
        sessionId: 'sess_1',
        bakeryId: 'bakery_1',
        email: 'admin@oak.test',
        name: 'Admin User',
        role: UserRole.ADMIN,
        roles: [UserRole.ADMIN],
        restricted: false,
      },
    } as AuthenticatedRequest;

    identityClientService.checkPermission.mockRejectedValue(
      new IdentityServiceUnavailableError(),
    );

    await expect(guard.canActivate(createHttpContext(request))).resolves.toBe(
      true,
    );
  });
});

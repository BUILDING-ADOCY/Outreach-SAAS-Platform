import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '../src/common/enums/user-role.enum';
import type { AuthenticatedRequest } from '../src/common/interfaces/authenticated-request.interface';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';
import {
  IdentityRole,
  type IdentitySessionValidationResponse,
} from '../src/modules/identity-client/dto/identity-contract.dto';
import { IdentityServiceUnavailableError } from '../src/modules/identity-client/errors/identity-client.error';
import type { ModuleRef } from '@nestjs/core';

function createHttpContext(request: AuthenticatedRequest): ExecutionContext {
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

function createValidSession(): IdentitySessionValidationResponse {
  return {
    valid: true,
    session: {
      id: 'sess_1',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      restricted: false,
      lastSeenAt: new Date().toISOString(),
    },
    user: {
      id: 'user_1',
      email: 'owner@oak.test',
      firstName: 'Oak',
      lastName: 'Owner',
      phoneNumber: '+15555550123',
      emailVerifiedAt: new Date().toISOString(),
      phoneVerifiedAt: new Date().toISOString(),
      status: 'ACTIVE',
    },
    organization: {
      id: 'org_1',
      name: 'Oak Street Bakery',
      slug: 'oak-street-bakery',
      status: 'ACTIVE',
      primaryEmail: 'owner@oak.test',
      primaryPhone: '+15555550123',
      acceptedTermsAt: new Date().toISOString(),
    },
    roles: [IdentityRole.MERCHANT_OWNER],
    memberships: [
      {
        id: 'member_1',
        organizationId: 'org_1',
        role: IdentityRole.MERCHANT_OWNER,
        status: 'ACTIVE',
      },
    ],
  };
}

describe('JwtAuthGuard', () => {
  const identityClientService = {
    validateSession: jest.fn(),
  };
  const identityCacheService = {
    getSession: jest.fn(),
    setSession: jest.fn(),
    deleteSession: jest.fn(),
  };
  const identityDomainSyncService = {
    ensureBakeryContext: jest.fn(),
  };
  const configService = {
    get: jest.fn().mockReturnValue('bk_session'),
  };
  const moduleRef = {
    get: jest.fn(),
  };

  const guard = new JwtAuthGuard(
    identityClientService as never,
    identityCacheService as never,
    identityDomainSyncService as never,
    configService as unknown as ConfigService,
    moduleRef as unknown as ModuleRef,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    identityDomainSyncService.ensureBakeryContext.mockResolvedValue({
      bakery: { id: 'bakery_1' },
      primaryRole: UserRole.OWNER,
    });
  });

  it('rejects invalid delegated sessions', async () => {
    const request = {
      method: 'GET',
      url: '/api/bakery/profile',
      headers: {
        cookie: 'bk_session=session-token',
      },
    } as AuthenticatedRequest;

    identityCacheService.getSession.mockResolvedValue(undefined);
    identityClientService.validateSession.mockResolvedValue({
      valid: false,
      session: null,
      user: null,
      organization: null,
      roles: [],
      memberships: [],
    } satisfies IdentitySessionValidationResponse);

    await expect(
      guard.canActivate(createHttpContext(request)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(identityCacheService.deleteSession).toHaveBeenCalledWith(
      'session-token',
    );
  });

  it('hydrates requests from cached delegated identity context', async () => {
    const request = {
      method: 'GET',
      url: '/api/bakery/profile',
      headers: {
        cookie: 'bk_session=session-token',
      },
    } as AuthenticatedRequest;

    identityCacheService.getSession.mockResolvedValue(createValidSession());

    await expect(guard.canActivate(createHttpContext(request))).resolves.toBe(
      true,
    );
    expect(identityClientService.validateSession).not.toHaveBeenCalled();
    expect(request.user).toEqual(
      expect.objectContaining({
        id: 'user_1',
        bakeryId: 'bakery_1',
        identityOrganizationId: 'org_1',
        role: UserRole.OWNER,
      }),
    );
  });

  it('returns service unavailable when identity validation cannot be reached and no cache exists', async () => {
    const request = {
      method: 'GET',
      url: '/api/bakery/profile',
      headers: {
        cookie: 'bk_session=session-token',
      },
    } as AuthenticatedRequest;

    identityCacheService.getSession.mockResolvedValue(undefined);
    identityClientService.validateSession.mockRejectedValue(
      new IdentityServiceUnavailableError(),
    );

    await expect(
      guard.canActivate(createHttpContext(request)),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

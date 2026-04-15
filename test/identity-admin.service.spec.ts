import { NotFoundException } from '@nestjs/common';
import { IdentityAdminService } from '../src/modules/identity-client/identity-admin.service';

describe('IdentityAdminService', () => {
  const identityClientService = {
    acceptInvite: jest.fn(),
    getUser: jest.fn(),
  };
  const identityDomainSyncService = {
    findBakeryByIdentityOrganizationId: jest.fn(),
    syncAcceptedInvite: jest.fn(),
  };
  const businessAuditService = {
    log: jest.fn(),
  };

  const service = new IdentityAdminService(
    identityClientService as never,
    identityDomainSyncService as never,
    businessAuditService as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('syncs bakery membership context after delegated invite acceptance', async () => {
    identityClientService.acceptInvite.mockResolvedValue({
      accepted: true,
      emailVerificationRequired: false,
      organizationId: 'org_1',
      userId: 'user_staff',
      role: 'merchant_staff',
    });
    identityDomainSyncService.findBakeryByIdentityOrganizationId.mockResolvedValue(
      {
        id: 'bakery_1',
      },
    );
    identityClientService.getUser.mockResolvedValue({
      email: 'staff@oak.test',
    });

    const result = await service.acceptInvite(
      {
        token: 'invite-token',
        password: 'StrongPassword123!',
      },
      'corr_1',
    );

    expect(result.accepted).toBe(true);
    expect(identityDomainSyncService.syncAcceptedInvite).toHaveBeenCalledWith({
      bakeryId: 'bakery_1',
      identityOrganizationId: 'org_1',
      identityUserId: 'user_staff',
      email: 'staff@oak.test',
      role: 'merchant_staff',
    });
  });

  it('fails invite acceptance sync when the bakery context has not been materialized yet', async () => {
    identityClientService.acceptInvite.mockResolvedValue({
      accepted: true,
      emailVerificationRequired: false,
      organizationId: 'org_1',
      userId: 'user_staff',
      role: 'merchant_staff',
    });
    identityDomainSyncService.findBakeryByIdentityOrganizationId.mockResolvedValue(
      null,
    );

    await expect(
      service.acceptInvite(
        {
          token: 'invite-token',
          password: 'StrongPassword123!',
        },
        'corr_1',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BakeryService } from '../src/modules/bakery/bakery.service';

function createBakery() {
  return {
    id: 'bakery_1',
    name: 'Oak Street Bakery',
    slug: 'oak-street-bakery',
    identityOrganizationId: 'org_1',
    isPublished: false,
  };
}

describe('BakeryService publish flow', () => {
  const bakeryRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    exists: jest.fn(),
  };
  const bakerySettingsRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };
  const identityClientService = {
    getPublishEligibility: jest.fn(),
    checkStepUp: jest.fn(),
  };
  const identityDomainSyncService = {
    syncBakeryState: jest.fn(),
  };
  const businessAuditService = {
    log: jest.fn(),
  };
  const configService = {
    get: jest.fn(),
  };

  const service = new BakeryService(
    bakeryRepository as never,
    bakerySettingsRepository as never,
    identityClientService as never,
    identityDomainSyncService as never,
    businessAuditService as never,
    configService as unknown as ConfigService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    bakeryRepository.findOne.mockResolvedValue(createBakery());
    bakeryRepository.save.mockImplementation((entity: unknown) => entity);
    configService.get.mockReturnValue(false);
    identityDomainSyncService.syncBakeryState.mockResolvedValue(undefined);
  });

  it('blocks bakery publishing when delegated eligibility checks fail', async () => {
    identityClientService.getPublishEligibility.mockResolvedValue({
      canPublish: false,
      reasons: ['ownerEmailVerified', 'hasPublishedProducts'],
      checks: {
        ownerEmailVerified: false,
        primaryContactVerified: true,
        billingConfigured: true,
        hasPublishedProducts: false,
        requiredStoreProfileComplete: true,
        acceptedTerms: true,
      },
    });

    await expect(
      service.publishBakery('bakery_1', 'user_1', 'corr_1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(bakeryRepository.save).not.toHaveBeenCalled();
  });

  it('publishes the bakery when delegated eligibility checks pass', async () => {
    identityClientService.getPublishEligibility.mockResolvedValue({
      canPublish: true,
      reasons: [],
      checks: {
        ownerEmailVerified: true,
        primaryContactVerified: true,
        billingConfigured: true,
        hasPublishedProducts: true,
        requiredStoreProfileComplete: true,
        acceptedTerms: true,
      },
    });

    const result = await service.publishBakery('bakery_1', 'user_1', 'corr_1');

    expect(result.isPublished).toBe(true);
    expect(bakeryRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'bakery_1',
        isPublished: true,
      }),
    );
    expect(businessAuditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'bakery.published',
        identityUserId: 'user_1',
      }),
    );
  });
});

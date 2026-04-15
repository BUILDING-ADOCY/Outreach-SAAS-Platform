import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole } from '../../common/enums/user-role.enum';
import { BakerySettings } from '../bakery/entities/bakery-settings.entity';
import { Bakery } from '../bakery/entities/bakery.entity';
import { Product } from '../menu/entities/product.entity';
import {
  IdentityRole,
  IdentityMemberResponse,
  IdentitySessionValidationResponse,
} from './dto/identity-contract.dto';
import { BakeryIdentityMember } from './entities/bakery-identity-member.entity';
import { IdentityClientService } from './identity-client.service';

@Injectable()
export class IdentityDomainSyncService {
  private readonly logger = new Logger(IdentityDomainSyncService.name);

  constructor(
    @InjectRepository(Bakery)
    private readonly bakeryRepository: Repository<Bakery>,
    @InjectRepository(BakerySettings)
    private readonly bakerySettingsRepository: Repository<BakerySettings>,
    @InjectRepository(BakeryIdentityMember)
    private readonly bakeryIdentityMemberRepository: Repository<BakeryIdentityMember>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly identityClientService: IdentityClientService,
  ) {}

  async ensureBakeryContext(
    session: IdentitySessionValidationResponse,
    correlationId?: string,
  ): Promise<{
    bakery: Bakery;
    primaryRole: UserRole;
  }> {
    if (!session.organization || !session.user) {
      throw new NotFoundException(
        'Identity session is missing organization context',
      );
    }

    let bakery = await this.bakeryRepository.findOne({
      where: {
        identityOrganizationId: session.organization.id,
      },
      relations: {
        settings: true,
      },
    });

    if (!bakery) {
      const organization = await this.identityClientService.getOrganization(
        session.organization.id,
        correlationId,
      );

      bakery = await this.bakeryRepository.save(
        this.bakeryRepository.create({
          name: organization.name,
          slug: await this.generateUniqueBakerySlug(organization.slug),
          email: organization.primaryEmail,
          phone: organization.primaryPhone,
          identityOrganizationId: organization.id,
          isActive: true,
          isPublished: false,
          acceptedTermsAt: organization.acceptedTermsAt
            ? new Date(organization.acceptedTermsAt)
            : null,
        }),
      );

      await this.bakerySettingsRepository.save(
        this.bakerySettingsRepository.create({
          bakeryId: bakery.id,
          currency: 'USD',
          timezone: 'UTC',
          orderPrefix: this.buildOrderPrefix(organization.name),
          allowOnlineOrders: true,
          allowCashOnDelivery: true,
          taxRate: 0,
        }),
      );

      bakery = await this.bakeryRepository.findOneOrFail({
        where: { id: bakery.id },
        relations: {
          settings: true,
        },
      });
    }

    await this.syncMemberships(bakery.id, session);
    await this.syncBakeryState(bakery.id, correlationId);

    return {
      bakery,
      primaryRole: this.mapIdentityRoleToUserRole(session.roles[0]),
    };
  }

  async syncAcceptedInvite(params: {
    bakeryId: string;
    identityOrganizationId: string;
    identityUserId: string;
    email: string;
    role: string;
  }): Promise<void> {
    await this.bakeryIdentityMemberRepository.upsert(
      {
        bakeryId: params.bakeryId,
        identityOrganizationId: params.identityOrganizationId,
        identityUserId: params.identityUserId,
        email: params.email,
        role: params.role,
        invitedByIdentityUserId: null,
        lastSyncedAt: new Date(),
      },
      ['bakeryId', 'identityUserId'],
    );
  }

  async findBakeryByIdentityOrganizationId(
    identityOrganizationId: string,
  ): Promise<Bakery | null> {
    return this.bakeryRepository.findOne({
      where: {
        identityOrganizationId,
      },
    });
  }

  private async syncMemberships(
    bakeryId: string,
    session: IdentitySessionValidationResponse,
  ): Promise<void> {
    if (!session.user) {
      return;
    }

    for (const membership of session.memberships) {
      await this.bakeryIdentityMemberRepository.upsert(
        {
          bakeryId,
          identityOrganizationId: membership.organizationId,
          identityUserId: session.user.id,
          email: session.user.email,
          role: membership.role,
          invitedByIdentityUserId: null,
          lastSyncedAt: new Date(),
        },
        ['bakeryId', 'identityUserId'],
      );
    }
  }

  async syncMemberSnapshot(params: {
    bakeryId: string;
    identityOrganizationId: string;
    member: IdentityMemberResponse;
  }): Promise<void> {
    await this.bakeryIdentityMemberRepository.upsert(
      {
        bakeryId: params.bakeryId,
        identityOrganizationId: params.identityOrganizationId,
        identityUserId: params.member.user.id,
        email: params.member.user.email,
        role: params.member.role ?? params.member.roleKey ?? 'merchant_staff',
        invitedByIdentityUserId: null,
        lastSyncedAt: new Date(),
      },
      ['bakeryId', 'identityUserId'],
    );
  }

  async syncMembersSnapshot(params: {
    bakeryId: string;
    identityOrganizationId: string;
    members: IdentityMemberResponse[];
  }): Promise<void> {
    for (const member of params.members) {
      await this.syncMemberSnapshot({
        bakeryId: params.bakeryId,
        identityOrganizationId: params.identityOrganizationId,
        member,
      });
    }
  }

  async syncBakeryState(
    bakeryId: string,
    correlationId?: string,
    strict = false,
  ): Promise<void> {
    const bakery = await this.bakeryRepository.findOne({
      where: { id: bakeryId },
      relations: {
        settings: true,
      },
    });

    if (!bakery?.identityOrganizationId || !bakery.settings) {
      return;
    }

    const publishedProductsCount = await this.productRepository.count({
      where: {
        bakeryId,
        isPublished: true,
      },
    });

    const requiredStoreProfileComplete = Boolean(
      bakery.name &&
      bakery.slug &&
      bakery.email &&
      bakery.phone &&
      bakery.address &&
      bakery.city &&
      bakery.state &&
      bakery.country &&
      bakery.postalCode,
    );

    try {
      await this.identityClientService.syncOrganizationDomainState(
        bakery.identityOrganizationId,
        {
          primaryEmail: bakery.email,
          primaryPhone: bakery.phone,
          billingConfiguredAt:
            bakery.settings.paymentAccountConfiguredAt?.toISOString() ?? null,
          requiredStoreProfileComplete,
          acceptedTermsAt: bakery.acceptedTermsAt?.toISOString() ?? null,
          publishedProductsCount,
        },
        correlationId,
      );
    } catch (error) {
      if (strict) {
        throw error;
      }

      this.logger.warn(
        `Identity domain sync failed for bakery ${bakeryId}: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  private mapIdentityRoleToUserRole(role?: IdentityRole): UserRole {
    switch (role) {
      case IdentityRole.PLATFORM_ADMIN:
        return UserRole.PLATFORM_ADMIN;
      case IdentityRole.MERCHANT_OWNER:
        return UserRole.OWNER;
      case IdentityRole.MERCHANT_ADMIN:
        return UserRole.ADMIN;
      case IdentityRole.MERCHANT_STAFF:
      default:
        return UserRole.STAFF;
    }
  }

  private async generateUniqueBakerySlug(baseSlug: string): Promise<string> {
    let slug = this.slugify(baseSlug);
    let suffix = 1;

    while (await this.bakeryRepository.exists({ where: { slug } })) {
      suffix += 1;
      slug = `${this.slugify(baseSlug)}-${suffix}`;
    }

    return slug;
  }

  private slugify(value: string): string {
    return (
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'bakery'
    );
  }

  private buildOrderPrefix(name: string): string {
    const letters = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return (letters.slice(0, 3) || 'ORD').padEnd(3, 'X');
  }
}
